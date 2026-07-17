export default function Anomalies({ anomalies }) {
  const { large_commits = [], terse_messages = [] } = anomalies || {};
  if (large_commits.length === 0 && terse_messages.length === 0) {
    return <p className="text-sm text-muted font-mono">аномалий не найдено — история выглядит чисто</p>;
  }
  return (
    <div className="space-y-4">
      {large_commits.length > 0 && (
        <div>
          <div className="text-xs font-mono text-amber mb-2">необычно крупные коммиты</div>
          <div className="space-y-1.5">
            {large_commits.map((c) => (
              <div key={c.hash} className="flex justify-between text-xs font-mono">
                <span className="text-fg truncate mr-3">{c.hash} {c.subject}</span>
                <span className="text-amber shrink-0">{c.changes} строк</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {terse_messages.length > 0 && (
        <div>
          <div className="text-xs font-mono text-diffred mb-2">слишком короткие сообщения коммитов</div>
          <div className="space-y-1.5">
            {terse_messages.map((c) => (
              <div key={c.hash} className="flex justify-between text-xs font-mono">
                <span className="text-fg">{c.hash}</span>
                <span className="text-muted">"{c.subject}"</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
