export default function FileChurnList({ files }) {
  if (!files || files.length === 0) {
    return <p className="text-sm text-muted font-mono">нет данных</p>;
  }
  const max = Math.max(...files.map((f) => f.changes));
  return (
    <div className="space-y-2">
      {files.map((f) => (
        <div key={f.file} className="flex items-center gap-3">
          <span className="font-mono text-xs text-fg truncate flex-1" title={f.file}>
            {f.file}
          </span>
          <div className="w-24 h-1.5 rounded-full bg-black/30 overflow-hidden shrink-0">
            <div
              className="h-full rounded-full bg-amber"
              style={{ width: `${(f.changes / max) * 100}%` }}
            />
          </div>
          <span className="font-mono text-xs text-muted w-6 text-right shrink-0">{f.changes}</span>
        </div>
      ))}
    </div>
  );
}
