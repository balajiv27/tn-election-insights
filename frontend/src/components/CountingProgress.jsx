import { RadialBarChart, RadialBar, ResponsiveContainer } from "recharts";
import { PARTY_COLORS } from "../constants";

export default function CountingProgress({ countingProgressPct, partyTotals, constituencies }) {
  const pct = countingProgressPct ?? 0;

  // Party-wise declared vs in-progress
  const partyProgress = Object.entries(partyTotals ?? {})
    .filter(([, s]) => s.total > 0)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 8);

  const gaugeData = [
    { name: "progress", value: pct, fill: "#C41E3A" },
  ];

  return (
    <div className="card">
      <h2 className="section-title mb-4">Counting Progress</h2>

      {/* Radial gauge */}
      <div className="relative mx-auto" style={{ width: 200, height: 200 }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="65%"
            outerRadius="90%"
            startAngle={225}
            endAngle={-45}
            data={[{ value: 100, fill: "#2A2D35" }, ...gaugeData]}
            barSize={18}
          >
            <RadialBar dataKey="value" cornerRadius={8} background={false} />
          </RadialBarChart>
        </ResponsiveContainer>

        {/* Center text overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-mono text-3xl font-bold text-white">{pct.toFixed(1)}%</span>
          <span className="text-xs text-gray-400 mt-1">Counted</span>
        </div>
      </div>

      <p className="text-center text-xs text-gray-500 mt-2 mb-6">
        Rounds completed across all 234 constituencies
      </p>

      {/* Per-party mini bars */}
      <div className="space-y-2">
        {partyProgress.map(([party, stats]) => {
          const wonPct = stats.total > 0 ? (stats.won / stats.total) * 100 : 0;
          const leadingPct = stats.total > 0 ? (stats.leading / stats.total) * 100 : 0;
          return (
            <div key={party} className="flex items-center gap-3">
              <span
                className="w-14 text-right text-xs font-mono text-gray-300 flex-shrink-0"
              >
                {party}
              </span>
              <div className="flex-1 bg-bg rounded-full h-3 overflow-hidden flex">
                <div
                  className="h-full rounded-l-full"
                  style={{
                    width: `${wonPct}%`,
                    backgroundColor: PARTY_COLORS[party] || PARTY_COLORS.OTHER,
                  }}
                />
                <div
                  className="h-full"
                  style={{
                    width: `${leadingPct}%`,
                    backgroundColor: PARTY_COLORS[party] || PARTY_COLORS.OTHER,
                    opacity: 0.4,
                  }}
                />
              </div>
              <span className="text-xs font-mono text-white w-6 text-right flex-shrink-0">
                {stats.total}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-4 mt-4 justify-center text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-accent inline-block" /> Won
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-accent/40 inline-block" /> Leading
        </span>
      </div>
    </div>
  );
}
