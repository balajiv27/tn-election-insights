import { Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Cell, LabelList } from "recharts";
import { PARTY_COLORS, PARTY_FULL_NAMES } from "../constants";

const TOTAL_SEATS = 234;

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const { party, won, leading, total } = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-sm shadow-xl">
      <p className="font-semibold text-white mb-1">{PARTY_FULL_NAMES[party] || party}</p>
      <p className="text-gray-300">Won: <span className="text-white font-mono">{won}</span></p>
      <p className="text-gray-300">Leading: <span className="text-white font-mono">{leading}</span></p>
      <p className="text-gray-300">Total: <span className="text-accent font-mono font-bold">{total}</span></p>
    </div>
  );
}

export default function PartyBar({ partyTotals }) {
  if (!partyTotals) return null;

  const sorted = Object.entries(partyTotals)
    .map(([party, stats]) => ({ party, ...stats }))
    .filter((p) => p.total > 0)
    .sort((a, b) => b.total - a.total);

  const data = sorted.map((p) => ({
    ...p,
    pct: ((p.total / TOTAL_SEATS) * 100).toFixed(1),
  }));

  return (
    <div className="card">
      <h2 className="section-title mb-4">Party-wise Seat Tally</h2>

      {/* Stacked visual bar */}
      <div className="flex w-full h-12 rounded-lg overflow-hidden mb-4">
        {data.map((p) => (
          <Tooltip key={p.party} content={<CustomTooltip />}>
            <div
              className="relative flex items-center justify-center overflow-hidden transition-all"
              style={{
                width: `${(p.total / TOTAL_SEATS) * 100}%`,
                backgroundColor: PARTY_COLORS[p.party] || PARTY_COLORS.OTHER,
                minWidth: p.total > 0 ? 2 : 0,
              }}
              title={`${p.party}: ${p.total}`}
            >
              {p.total >= 8 && (
                <span className="text-white text-xs font-mono font-bold drop-shadow select-none">
                  {p.party}
                  <span className="ml-1 opacity-80">{p.total}</span>
                </span>
              )}
            </div>
          </Tooltip>
        ))}
      </div>

      {/* Legend pills */}
      <div className="flex flex-wrap gap-2">
        {data.map((p) => (
          <div
            key={p.party}
            className="flex items-center gap-1.5 bg-bg px-2.5 py-1 rounded-full border border-border"
          >
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: PARTY_COLORS[p.party] || PARTY_COLORS.OTHER }}
            />
            <span className="text-xs font-mono text-gray-200">{p.party}</span>
            <span className="text-xs font-mono font-bold text-white">{p.total}</span>
          </div>
        ))}
      </div>

      {/* Recharts horizontal bar for detail */}
      <div className="mt-6" style={{ height: Math.max(data.length * 36, 120) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 0, right: 40, left: 60, bottom: 0 }}
          >
            <XAxis type="number" domain={[0, TOTAL_SEATS]} tick={{ fill: "#6B7280", fontSize: 11 }} />
            <YAxis type="category" dataKey="party" tick={{ fill: "#D1D5DB", fontSize: 12 }} width={55} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.05)" }} />
            <Bar dataKey="won" name="Won" stackId="a" radius={[0, 0, 0, 0]}>
              {data.map((p) => (
                <Cell key={p.party} fill={PARTY_COLORS[p.party] || PARTY_COLORS.OTHER} />
              ))}
              <LabelList
                dataKey="won"
                position="insideRight"
                style={{ fill: "#fff", fontSize: 11, fontFamily: "DM Mono, monospace" }}
                formatter={(v) => (v > 0 ? v : "")}
              />
            </Bar>
            <Bar dataKey="leading" name="Leading" stackId="a" radius={[0, 4, 4, 0]}>
              {data.map((p) => (
                <Cell
                  key={p.party}
                  fill={PARTY_COLORS[p.party] || PARTY_COLORS.OTHER}
                  fillOpacity={0.45}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
