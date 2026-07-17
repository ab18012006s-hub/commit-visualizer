export default function ContributorList({ contributors }) {
  if (!contributors || contributors.length === 0) {
    return <p className="text-sm text-muted font-mono">нет данных</p>;
  }
  const max = Math.max(...contributors.map((c) => c.commits));
  return (
    <div className="space-y-2.5">
      {contributors.slice(0, 8).map((c) => (
        <div key={c.author}>
          <div className="flex justify-between text-xs font-mono mb-1">
            <span className="text-fg">{c.author}</span>
            <span className="text-muted">
              {c.commits} коммит(ов) ·{" "}
              <span className="text-diffgreen">+{c.insertions}</span>{" "}
              <span className="text-diffred">-{c.deletions}</span>
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-black/30 overflow-hidden">
            <div
              className="h-full rounded-full bg-diffgreen"
              style={{ width: `${(c.commits / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
