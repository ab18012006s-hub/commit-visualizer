import { BarChart, Bar, XAxis, ResponsiveContainer, Tooltip } from "recharts";

export default function ActivityRhythm({ weekdayTotals, hourTotals, bestWeekday, bestHour }) {
  return (
    <div className="grid sm:grid-cols-2 gap-6">
      <div>
        <div className="text-xs font-mono text-muted mb-2">по дням недели</div>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekdayTotals}>
              <XAxis dataKey="day" tick={{ fill: "#8A8D9E", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#1A1C25", border: "1px solid #2A2C38", fontSize: 12 }} />
              <Bar dataKey="count" fill="#9D7CD8" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {bestWeekday && <p className="text-xs text-muted mt-1 font-mono">пик: {bestWeekday}</p>}
      </div>
      <div>
        <div className="text-xs font-mono text-muted mb-2">по часам суток</div>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hourTotals}>
              <XAxis dataKey="hour" tick={{ fill: "#8A8D9E", fontSize: 9 }} axisLine={false} tickLine={false} interval={3} />
              <Tooltip contentStyle={{ background: "#1A1C25", border: "1px solid #2A2C38", fontSize: 12 }} />
              <Bar dataKey="count" fill="#4C8DBB" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {bestHour !== null && bestHour !== undefined && (
          <p className="text-xs text-muted mt-1 font-mono">пик: {bestHour}:00</p>
        )}
      </div>
    </div>
  );
}
