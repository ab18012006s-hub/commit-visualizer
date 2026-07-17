import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function Timeline({ timeline }) {
  if (!timeline || timeline.length === 0) {
    return <p className="text-sm text-muted font-mono">нет данных</p>;
  }
  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={timeline}>
          <defs>
            <linearGradient id="fillGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4CBB6C" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#4CBB6C" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#2A2C38" />
          <XAxis dataKey="date" tick={{ fill: "#8A8D9E", fontSize: 10 }} minTickGap={40} />
          <YAxis tick={{ fill: "#8A8D9E", fontSize: 10 }} allowDecimals={false} />
          <Tooltip contentStyle={{ background: "#1A1C25", border: "1px solid #2A2C38", fontSize: 12 }} />
          <Area type="monotone" dataKey="count" stroke="#4CBB6C" fill="url(#fillGreen)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
