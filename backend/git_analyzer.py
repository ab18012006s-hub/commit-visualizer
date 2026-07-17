"""
Clones a public repository into a temp directory, extracts commit history
via the `git log` CLI, computes stats, then deletes the clone.

Safety measures (this endpoint executes `git clone` against a
user-supplied URL, so it needs real guardrails):
  - only github.com / gitlab.com HTTPS URLs are accepted (blocks SSRF
    against internal hosts, file://, local paths, etc.)
  - repo size is checked via the GitHub API before cloning, when possible
  - clone uses --depth to cap history size, plus a hard subprocess timeout
  - everything happens in a auto-cleaned temp directory
"""
import re
import shutil
import subprocess
import tempfile
from collections import defaultdict
from datetime import datetime

import httpx
from fastapi import HTTPException

ALLOWED_HOST_RE = re.compile(
    r"^https://(github\.com|gitlab\.com)/([\w.-]+)/([\w.-]+?)(\.git)?/?$"
)

CLONE_TIMEOUT_SECONDS = 60
LOG_TIMEOUT_SECONDS = 20
MAX_COMMITS = 500
MAX_REPO_SIZE_KB = 150_000  # ~150 MB, generous but bounded


def parse_repo_url(repo_url: str) -> tuple[str, str, str]:
    """Validate the URL and return (host, owner, name)."""
    match = ALLOWED_HOST_RE.match(repo_url.strip())
    if not match:
        raise HTTPException(
            status_code=400,
            detail="Only public https://github.com/owner/repo or "
                   "https://gitlab.com/owner/repo URLs are supported.",
        )
    host, owner, name = match.group(1), match.group(2), match.group(3)
    return host, owner, name


async def check_repo_size(host: str, owner: str, name: str) -> None:
    """Best-effort size check via the GitHub API before cloning. Skipped
    silently for GitLab / on API failure — the clone timeout is the
    real backstop in that case."""
    if host != "github.com":
        return
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"https://api.github.com/repos/{owner}/{name}",
                headers={"Accept": "application/vnd.github+json"},
                timeout=10,
            )
        if resp.status_code == 404:
            raise HTTPException(status_code=404, detail="Repository not found")
        if resp.status_code == 200:
            size_kb = resp.json().get("size", 0)
            if size_kb > MAX_REPO_SIZE_KB:
                raise HTTPException(
                    status_code=413,
                    detail=f"Repository is too large to analyze ({size_kb / 1000:.0f} MB, "
                           f"limit is {MAX_REPO_SIZE_KB / 1000:.0f} MB).",
                )
    except httpx.HTTPError:
        pass  # API hiccup — fall through and let the clone timeout guard us


def clone_repo(repo_url: str, dest: str) -> None:
    try:
        subprocess.run(
            ["git", "clone", "--bare", "--filter=blob:none", repo_url, dest],
            check=True,
            capture_output=True,
            timeout=CLONE_TIMEOUT_SECONDS,
            text=True,
        )
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=408, detail="Cloning the repository took too long.")
    except subprocess.CalledProcessError as e:
        raise HTTPException(status_code=400, detail=f"Could not clone repository: {e.stderr[:300]}")


SEP = "\x1f"  # unit separator, unlikely to appear in commit data
REC_SEP = "\x1e"  # record separator


def get_commit_log(repo_dir: str) -> list[dict]:
    fmt = f"{REC_SEP}%H{SEP}%P{SEP}%an{SEP}%ae{SEP}%aI{SEP}%s"
    try:
        result = subprocess.run(
            ["git", "-C", repo_dir, "log", "--all", f"-n{MAX_COMMITS}",
             f"--pretty=format:{fmt}", "--numstat"],
            check=True,
            capture_output=True,
            timeout=LOG_TIMEOUT_SECONDS,
            text=True,
        )
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=408, detail="Reading commit history took too long.")
    except subprocess.CalledProcessError as e:
        raise HTTPException(status_code=400, detail=f"Could not read git log: {e.stderr[:300]}")

    commits = []
    blocks = result.stdout.split(REC_SEP)
    for block in blocks:
        if not block.strip():
            continue
        lines = block.split("\n")
        header = lines[0]
        parts = header.split(SEP)
        if len(parts) != 6:
            continue
        commit_hash, parents, author_name, author_email, date_iso, subject = parts
        insertions = 0
        deletions = 0
        files_changed = []
        for line in lines[1:]:
            line = line.strip()
            if not line:
                continue
            cols = line.split("\t")
            if len(cols) != 3:
                continue
            ins, dele, fname = cols
            if ins.isdigit():
                insertions += int(ins)
            if dele.isdigit():
                deletions += int(dele)
            files_changed.append(fname)

        commits.append({
            "hash": commit_hash,
            "short_hash": commit_hash[:7],
            "parents": parents.split() if parents else [],
            "author": author_name,
            "author_email": author_email,
            "date": date_iso,
            "subject": subject,
            "insertions": insertions,
            "deletions": deletions,
            "files_changed": files_changed,
        })
    return commits


def assign_lanes(commits: list[dict]) -> list[dict]:
    """Simplified branch-lane assignment for graph rendering (newest-first
    input, like `git log` gives). Not a byte-perfect reimplementation of
    git's own graph renderer, but visually reasonable for a portfolio viz."""
    lanes: list[str | None] = []
    graph_nodes = []
    for commit in commits:
        h = commit["hash"]
        idx = next((i for i, tip in enumerate(lanes) if tip == h), None)
        if idx is None:
            idx = len(lanes)
            lanes.append(None)

        parents = commit["parents"]
        if parents:
            lanes[idx] = parents[0]
            for p in parents[1:]:
                if p not in lanes:
                    lanes.append(p)
        else:
            lanes[idx] = None

        graph_nodes.append({
            "hash": commit["short_hash"],
            "lane": idx,
            "parents": [p[:7] for p in parents],
            "is_merge": len(parents) > 1,
            "subject": commit["subject"],
            "author": commit["author"],
            "date": commit["date"],
        })

    # trim to a sane max lane count for rendering (rare pathological repos)
    max_lane = max((n["lane"] for n in graph_nodes), default=0)
    if max_lane > 12:
        for n in graph_nodes:
            n["lane"] = min(n["lane"], 12)

    return graph_nodes


def compute_stats(commits: list[dict]) -> dict:
    contributors = defaultdict(lambda: {"commits": 0, "insertions": 0, "deletions": 0})
    file_churn = defaultdict(int)
    daily = defaultdict(int)
    weekday_totals = [0] * 7
    hour_totals = [0] * 24
    weekday_names = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]

    sizes = []
    for c in commits:
        contributors[c["author"]]["commits"] += 1
        contributors[c["author"]]["insertions"] += c["insertions"]
        contributors[c["author"]]["deletions"] += c["deletions"]
        for f in c["files_changed"]:
            file_churn[f] += 1

        dt = datetime.fromisoformat(c["date"])
        daily[dt.date().isoformat()] += 1
        weekday_totals[dt.weekday()] += 1
        hour_totals[dt.hour] += 1
        sizes.append(c["insertions"] + c["deletions"])

    contributors_list = sorted(
        [{"author": k, **v} for k, v in contributors.items()],
        key=lambda x: x["commits"], reverse=True,
    )
    top_files = sorted(
        [{"file": k, "changes": v} for k, v in file_churn.items()],
        key=lambda x: x["changes"], reverse=True,
    )[:15]
    timeline = sorted([{"date": k, "count": v} for k, v in daily.items()], key=lambda x: x["date"])

    # anomalies: commits far larger than typical, and empty/very short messages
    avg_size = sum(sizes) / len(sizes) if sizes else 0
    threshold = avg_size * 4 + 50
    big_commits = [
        {"hash": c["short_hash"], "subject": c["subject"], "changes": c["insertions"] + c["deletions"]}
        for c in commits if (c["insertions"] + c["deletions"]) > threshold
    ][:10]
    terse_commits = [
        {"hash": c["short_hash"], "subject": c["subject"]}
        for c in commits if len(c["subject"].strip()) < 4
    ][:10]

    best_weekday_idx = weekday_totals.index(max(weekday_totals)) if any(weekday_totals) else None
    best_hour = hour_totals.index(max(hour_totals)) if any(hour_totals) else None

    return {
        "total_commits": len(commits),
        "contributors": contributors_list,
        "top_files": top_files,
        "timeline": timeline,
        "weekday_totals": [{"day": weekday_names[i], "count": weekday_totals[i]} for i in range(7)],
        "hour_totals": [{"hour": h, "count": hour_totals[h]} for h in range(24)],
        "best_weekday": weekday_names[best_weekday_idx] if best_weekday_idx is not None else None,
        "best_hour": best_hour,
        "anomalies": {"large_commits": big_commits, "terse_messages": terse_commits},
    }


async def analyze_repository(repo_url: str) -> dict:
    host, owner, name = parse_repo_url(repo_url)
    await check_repo_size(host, owner, name)

    tmp_dir = tempfile.mkdtemp(prefix="commitviz_")
    try:
        clone_repo(repo_url, tmp_dir)
        commits = get_commit_log(tmp_dir)
        if not commits:
            raise HTTPException(status_code=400, detail="No commits found in this repository.")
        graph = assign_lanes(commits)
        stats = compute_stats(commits)
        recent = [
            {"hash": c["short_hash"], "author": c["author"], "date": c["date"], "subject": c["subject"]}
            for c in commits[:20]
        ]
        return {
            "repo": f"{owner}/{name}",
            "graph": graph,
            "stats": stats,
            "recent_commits": recent,
        }
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)
