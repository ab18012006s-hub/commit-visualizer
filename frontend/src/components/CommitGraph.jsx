const LANE_COLORS = ["#4CBB6C", "#E8A33D", "#9D7CD8", "#4C8DBB", "#E5534B", "#4CC9F0"];
const ROW_H = 36;
const COL_W = 24;
const PAD = 20;
const NODE_R = 6;
const MERGE_R = 7;
const MAX_RENDER = 60;

function formatWhen(iso) {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days < 1) return "сегодня";
  if (days === 1) return "1 день назад";
  if (days < 30) return `${days} дн. назад`;
  if (days < 365) return `${Math.floor(days / 30)} мес. назад`;
  // Older than a year — an absolute date reads more clearly than "N years ago"
  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
}

export default function CommitGraph({ nodes }) {
  if (!nodes || nodes.length === 0) {
    return <p className="text-sm text-muted font-mono">нет данных для графа</p>;
  }

  // Attach the row index directly to each node ONCE, then use this same
  // array everywhere below — never re-derive position from a node object
  // that doesn't carry `.row`, or coordinates silently become NaN.
  const positioned = nodes.slice(0, MAX_RENDER).map((n, i) => ({ ...n, row: i }));
  const byHash = Object.fromEntries(positioned.map((n) => [n.hash, n]));
  const maxLane = Math.max(...positioned.map((n) => n.lane), 0);

  const graphWidth = PAD * 2 + maxLane * COL_W;
  const dateColWidth = 100;
  const subjectStartX = graphWidth + 78;
  const totalWidth = subjectStartX + 380 + dateColWidth;
  const subjectMaxChars = Math.floor((380 - 16) / 7); // ~7px per monospace char at 12px
  const height = PAD * 2 + (positioned.length - 1) * ROW_H + PAD;

  const pos = (n) => ({ x: PAD + n.lane * COL_W, y: PAD + n.row * ROW_H });
  const usedLanes = [...new Set(positioned.map((n) => n.lane))].sort((a, b) => a - b);

  return (
    <div>
      <div className="flex items-center gap-4 mb-3 flex-wrap">
        {usedLanes.slice(0, 6).map((lane) => (
          <div key={lane} className="flex items-center gap-1.5 text-xs font-mono text-muted">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: LANE_COLORS[lane % LANE_COLORS.length] }}
            />
            ветка {lane}
          </div>
        ))}
        <div className="flex items-center gap-1.5 text-xs font-mono text-muted">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-ink border-2 border-fg" />
          merge-коммит
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-border bg-black/20">
        <svg width={totalWidth} height={height} className="font-mono block">
          {positioned.map((n) =>
            n.row % 2 === 1 ? (
              <rect
                key={`stripe-${n.hash}`}
                x="0"
                y={pos(n).y - ROW_H / 2}
                width={totalWidth}
                height={ROW_H}
                fill="#ffffff"
                opacity="0.02"
              />
            ) : null
          )}

          {positioned.map((n) =>
            n.parents.map((parentHash) => {
              const to = byHash[parentHash];
              if (!to) return null;
              const a = pos(n);
              const b = pos(to);
              const color = LANE_COLORS[n.lane % LANE_COLORS.length];
              const midY = (a.y + b.y) / 2;
              return (
                <path
                  key={`${n.hash}-${parentHash}`}
                  d={`M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`}
                  stroke={color}
                  strokeWidth="2"
                  fill="none"
                  opacity="0.6"
                />
              );
            })
          )}

          {positioned.map((n) => {
            const p = pos(n);
            const color = LANE_COLORS[n.lane % LANE_COLORS.length];
            const subject =
              n.subject.length > subjectMaxChars ? n.subject.slice(0, subjectMaxChars) + "…" : n.subject;
            return (
              <g key={n.hash}>
                <title>
                  {n.hash} · {n.author} · {new Date(n.date).toLocaleString("ru-RU")}
                  {"\n"}
                  {n.subject}
                </title>

                {n.is_merge ? (
                  <circle cx={p.x} cy={p.y} r={MERGE_R} fill="#12131A" stroke={color} strokeWidth="2.5" />
                ) : (
                  <circle cx={p.x} cy={p.y} r={NODE_R} fill={color} stroke="#12131A" strokeWidth="1.5" />
                )}

                <text x={graphWidth + 20} y={p.y + 4} fontSize="12" fontWeight="600" fill={color}>
                  {n.hash}
                </text>
                <text x={subjectStartX} y={p.y + 4} fontSize="12" fill="#EDEDED">
                  {subject}
                </text>
                <text x={totalWidth - 10} y={p.y + 4} fontSize="11" fill="#8A8D9E" textAnchor="end">
                  {formatWhen(n.date)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {nodes.length > MAX_RENDER && (
        <p className="text-xs text-muted mt-2 font-mono">
          показаны последние {MAX_RENDER} из {nodes.length} коммитов
        </p>
      )}
    </div>
  );
}
