import { useState, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ReferenceLine,
} from "recharts";
import { PARTY_COLORS } from "../constants";

const DEFAULT_THRESHOLD = 5000;

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const c = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-sm shadow-xl max-w-xs">
      <p className="font-semibold text-white mb-2">{c.name}</p>
      <p className="text-gray-300">
        Leading: <span className="text-white">{c.leading_candidate}</span>{" "}
        <span
          className="px-1.5 py-0.5 rounded text-xs font-mono text-white"
          style={{ backgroundColor: PARTY_COLORS[c.leading_party] || PARTY_COLORS.OTHER }}
        >
          {c.leading_party}
        </span>
      </p>
      <p className="text-gray-300 mt-1">
        Trailing: <span className="text-white">{c.trailing_candidate}</span>{" "}
        <span
          className="px-1.5 py-0.5 rounded text-xs font-mono text-white"
          style={{ backgroundColor: PARTY_COLORS[c.trailing_party] || PARTY_COLORS.OTHER }}
        >
          {c.trailing_party}
        </span>
      </p>
      <p className="text-gray-300 mt-1">
        Margin:{" "}
        <span className="text-accent font-mono font-bold">{c.margin?.toLocaleString() ?? "—"}</span>{" "}
        votes
      </p>
      <p className="text-gray-300">
        Rounds: <span className="font-mono text-white">{c.current_round}/{c.total_rounds}</span>
      </p>
    </div>
  );
}

export default function CloseContests({ constituencies }) {
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    return (constituencies ?? [])
      .filter((c) => c.margin != null && c.margin < threshold && c.status !== "Result Declared")
      .sort((a, b) => a.margin - b.margin);
  }, [constituencies, threshold]);

  const displayed = showAll ? filtered : filtered.slice(0, 30);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h2 className="section-title">Close Contests</h2>
        <div className="flex items-center gap-3">
          <label className="text-xs text-gray-400">
            Threshold:{" "}
            <span className="text-accent font-mono font-semibold">
              {threshold.toLocaleString()}
            </span>
          </label>
          <input
            type="range"
            min={500}
            max={10000}
            step={500}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-28 accent-accent"
          />
        </div>
      </div>

      <p className="text-xs text-gray-500 mb-4">
        {filtered.length} constituencies within {threshold.toLocaleString()} votes
      </p>

      {filtered.length === 0 ? (
        <p className="text-gray-500 text-sm text-center py-8">No close contests at this threshold</p>
      ) : (
        <>
          <div style={{ height: Math.min(displayed.length * 34 + 40, 600) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={displayed}
                margin={{ top: 0, right: 60, left: 110, bottom: 0 }}
              >
                <XAxis
                  type="number"
                  domain={[0, threshold]}
                  tick={{ fill: "#6B7280", fontSize: 10 }}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "#D1D5DB", fontSize: 10 }}
                  width={105}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <ReferenceLine x={1000} stroke="#C41E3A" strokeDasharray="4 2" strokeOpacity={0.5} />
                <ReferenceLine x={3000} stroke="#F4A261" strokeDasharray="4 2" strokeOpacity={0.4} />
                <Bar dataKey="margin" radius={[0, 4, 4, 0]}>
                  {displayed.map((c, i) => (
                    <Cell
                      key={i}
                      fill={PARTY_COLORS[c.leading_party] || PARTY_COLORS.OTHER}
                      fillOpacity={c.margin < 1000 ? 1 : c.margin < 3000 ? 0.8 : 0.6}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {filtered.length > 30 && (
            <button
              onClick={() => setShowAll((v) => !v)}
              className="mt-3 text-xs text-accent hover:text-accent/80 underline underline-offset-2"
            >
              {showAll ? "Show top 30" : `Show all ${filtered.length}`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
