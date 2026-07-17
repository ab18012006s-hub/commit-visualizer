export default function TerminalCard({ title, children, className = "" }) {
  return (
    <div className={`rounded-lg border border-border bg-panel overflow-hidden ${className}`}>
      <div className="flex items-center px-4 py-2.5 border-b border-border bg-black/20">
        <div className="terminal-dots flex mr-3">
          <span className="bg-diffred/70" />
          <span className="bg-amber/70" />
          <span className="bg-diffgreen/70" />
        </div>
        <span className="font-mono text-xs text-muted truncate">{title}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}
