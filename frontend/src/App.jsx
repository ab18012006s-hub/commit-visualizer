import { useState } from "react";
import { analyzeRepo } from "./api";
import TerminalCard from "./components/TerminalCard";
import CommitGraph from "./components/CommitGraph";
import ContributorList from "./components/ContributorList";
import FileChurnList from "./components/FileChurnList";
import Timeline from "./components/Timeline";
import ActivityRhythm from "./components/ActivityRhythm";
import Anomalies from "./components/Anomalies";

export default function App() {
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await analyzeRepo(repoUrl.trim());
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen font-sans">
      <div className="max-w-4xl mx-auto px-5 py-12">
        <header className="mb-8">
          <div className="font-mono text-xs text-diffgreen mb-2">
            $ git log --graph <span className="cursor-blink text-diffgreen">▌</span>
          </div>
          <h1 className="text-2xl font-semibold text-fg">Commit Visualizer</h1>
          <p className="text-sm text-muted mt-1">
            Граф коммитов, вклад авторов, файлы, которые меняются чаще всего, и ритм разработки —
            для любого публичного репозитория.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="mb-6">
          <TerminalCard title="input">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="flex-1 bg-black/30 border border-border rounded-md px-3 py-2 font-mono text-sm text-fg placeholder:text-muted/60 outline-none focus:border-diffgreen/60"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-md bg-diffgreen text-ink font-mono text-sm font-semibold hover:brightness-110 transition disabled:opacity-50"
              >
                {loading ? "клонирую..." : "analyze"}
              </button>
            </div>
            <p className="text-xs text-muted/70 mt-2 font-mono">
              только публичные репозитории github.com или gitlab.com, до ~150 МБ
            </p>
          </TerminalCard>
        </form>

        {error && (
          <div className="rounded-md border border-diffred/40 bg-diffreddim px-4 py-3 font-mono text-sm text-diffred mb-6">
            error: {error}
          </div>
        )}

        {loading && (
          <p className="font-mono text-sm text-muted">
            клонирую репозиторий и разбираю историю коммитов — это может занять до минуты…
          </p>
        )}

        {!loading && result && (
          <div className="space-y-5">
            <h2 className="font-mono text-sm text-muted">
              {result.repo} · {result.stats.total_commits} коммитов
            </h2>

            <TerminalCard title="git log --graph --oneline">
              <CommitGraph nodes={result.graph} />
            </TerminalCard>

            <TerminalCard title="commits --timeline">
              <Timeline timeline={result.stats.timeline} />
            </TerminalCard>

            <div className="grid md:grid-cols-2 gap-5">
              <TerminalCard title="shortlog --contributors">
                <ContributorList contributors={result.stats.contributors} />
              </TerminalCard>
              <TerminalCard title="churn --top-files">
                <FileChurnList files={result.stats.top_files} />
              </TerminalCard>
            </div>

            <TerminalCard title="activity --rhythm">
              <ActivityRhythm
                weekdayTotals={result.stats.weekday_totals}
                hourTotals={result.stats.hour_totals}
                bestWeekday={result.stats.best_weekday}
                bestHour={result.stats.best_hour}
              />
            </TerminalCard>

            <TerminalCard title="anomalies --scan">
              <Anomalies anomalies={result.stats.anomalies} />
            </TerminalCard>
          </div>
        )}

        {!loading && !result && !error && (
          <p className="font-mono text-sm text-muted/70">
            вставь ссылку на публичный GitHub/GitLab-репозиторий и нажми analyze
          </p>
        )}
      </div>
    </div>
  );
}
