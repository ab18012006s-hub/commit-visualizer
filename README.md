# Commit Visualizer

[![Python](https://img.shields.io/badge/Python-3.10+-4CBB6C?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-4CBB6C?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-4C8DBB?logo=react&logoColor=white)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-E8A33D.svg)](./LICENSE)

Drop in a public GitHub or GitLab repository URL and get a branch-aware
commit graph, per-contributor stats, the files that change most often, a
commit timeline, activity rhythm by weekday/hour, and a scan for anomalies
(unusually large commits, terse commit messages).

Unlike tools built on the GitHub REST API, this clones the repository
server-side and reads `git log` directly — so the commit graph reflects the
actual DAG (merges, branches, parent/child structure), not just a flattened
list of commits.

## Features

- **Commit graph** — branch-lane layout with merge commits highlighted
- **Contributors** — commits, insertions, deletions per author
- **File churn** — which files change most often (hotspots worth refactoring)
- **Timeline** — commits per day
- **Activity rhythm** — busiest weekday and hour of day
- **Anomaly scan** — unusually large commits, suspiciously short commit messages

## Stack

| Layer | Tech |
|---|---|
| Backend | FastAPI, `git` CLI via subprocess, temp-dir cloning with cleanup |
| Frontend | React (Vite), Tailwind CSS, Recharts, custom SVG commit graph |

## Safety notes (this service clones arbitrary URLs — read before deploying)

- Only `https://github.com/owner/repo` and `https://gitlab.com/owner/repo`
  URLs are accepted — blocks SSRF against internal hosts, `file://`, etc.
- Repo size is checked via the GitHub API before cloning (rejects anything
  over ~150 MB)
- Clone uses `--filter=blob:none` (partial clone) and a hard timeout
- History is capped at the last 500 commits
- The clone is deleted immediately after the commit log is extracted —
  nothing persists on disk between requests

## Quickstart

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Requires `git` to be installed and on PATH (already the case on virtually
every dev machine and on Render's Python runtime).

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## API

| Method | Path | Description |
|---|---|---|
| POST | `/api/analyze` | body: `{"repo_url": "https://github.com/owner/repo"}` → full analysis |

## Deployment

Same pattern as a typical FastAPI + Vite app:

1. Push to GitHub
2. **Render** → New → Blueprint → select this repo (picks up `render.yaml`
   automatically) → set `ALLOWED_ORIGIN` after the frontend is deployed
3. **Vercel** → Add New Project → Root Directory `frontend` → set
   `VITE_API_URL` to your Render backend URL → Deploy

> Free-tier Render instances spin down after 15 minutes idle — the first
> request after a pause takes ~30-50s.

## Known limitations

- Branch-lane assignment is a simplified approximation, not a byte-perfect
  reimplementation of `git log --graph` — visually reasonable, not a git
  internals tool
- History is capped at 500 commits per analysis, so very old repositories
  only show their most recent activity
- Private repositories aren't supported (no auth flow for cloning yet) —
  only public repos

## License

[MIT](./LICENSE)
