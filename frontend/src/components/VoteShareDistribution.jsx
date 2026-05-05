import { useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, Cell,
} from "recharts";
import { ALLIANCES } from "../constants";

const BUCKETS = [
  { label: "0–10%",  min: 0,  max: 10 },
  { label: "10–20%", min: 10, max: 20 },
  { label: "20–30%", min: 20, max: 30 },
  { label: "30–40%", min: 30, max: 40 },
  { label: "40–50%", min: 40, max: 50 },
  { label: "50–60%", min: 50, max: 60 },
  { label: "60%+",   min: 60, max: 100 },
];

function buildHistogram(constituencies) {
  const data = BUCKETS.map((b) => ({ ...b, "DMK+": 0, TVK: 0, "ADMK+": 0 }));

  for (const c of constituencies ?? []) {
    if (c.winner_vote_share == null) continue;
    const share = c.winner_vote_share;
    const alliance = c.alliance;
    if (!["DMK+", "TVK", "ADMK+"].includes(alliance)) continue;

    const bucket = data.find((b) => share >= b.min && share < b.max) || data[data.length - 1];
    bucket[alliance] = (bucket[alliance] || 0) + 1;
  }

  return data;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-xs shadow-xl">
      <p className="font-semibold text-white mb-2">Vote share {label}</p>
      {payload.map((p) => (
        p.value > 0 ? (
          <div key={p.name} className="flex items-center gap-2 mb-0.5">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
            <span className="text-gray-400">{p.name}</span>
            <span className="font-mono text-white ml-auto">{p.value} seats</span>
          </div>
        ) : null
      ))}
    </div>
  );
}

export default function VoteShareDistribution({ constituencies }) {
  const histData = useMemo(() => buildHistogram(constituencies), [constituencies]);
  const hasData = histData.some((b) => b["DMK+"] + b["TVK"] + b["ADMK+"] > 0);

  if (!hasData) {
    return (
      <div className="card">
        <h2 className="section-title mb-3">Vote Share Distribution</h2>
        <p className="text-gray-500 text-sm">
          Detailed vote data needed for this chart — available after constituency detail pages are scraped.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="section-title mb-1">Vote Share Distribution</h2>
      <p className="text-xs text-gray-500 mb-5">
        How winner vote shares are distributed across constituencies — shows each alliance's typical margin of victory
      </p>

      <div style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={histData}
            margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            barCategoryGap="20%"
            barGap={3}
          >
            <XAxis
              dataKey="label"
              tick={{ fill: "#9CA3AF", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              label={{ value: "Seats won", angle: -90, position: "insideLeft", fill: "#6B7280", fontSize: 10 }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12 }} />
            <Bar dataKey="DMK+" fill={ALLIANCES["DMK+"].color} radius={[3, 3, 0, 0]} />
            <Bar dataKey="TVK" fill={ALLIANCES["TVK"].color} radius={[3, 3, 0, 0]} />
            <Bar dataKey="ADMK+" fill={ALLIANCES["ADMK+"].color} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Insight callout */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {["DMK+", "TVK", "ADMK+"].map((alliance) => {
          const allConsts = (constituencies ?? []).filter((c) => c.alliance === alliance && c.winner_vote_share != null);
          if (!allConsts.length) return null;
          const avg = allConsts.reduce((s, c) => s + c.winner_vote_share, 0) / allConsts.length;
          const peak = BUCKETS.reduce((best, b) => {
            const hist = histData.find((h) => h.label === b.label);
            return (hist?.[alliance] ?? 0) > (best.count ?? 0)
              ? { label: b.label, count: hist[alliance] }
              : best;
          }, {});
          return (
            <div
              key={alliance}
              className="rounded-lg p-3"
              style={{ backgroundColor: `${ALLIANCES[alliance].color}0D`, border: `1px solid ${ALLIANCES[alliance].color}30` }}
            >
              <p className="text-xs font-semibold mb-1" style={{ color: ALLIANCES[alliance].color }}>{alliance}</p>
              <p className="text-xs text-gray-400">
                Avg winner share: <span className="text-white font-mono">{avg.toFixed(1)}%</span>
              </p>
              <p className="text-xs text-gray-500">
                Most common: <span className="text-gray-300">{peak.label}</span>
                {peak.count != null && <span className="ml-1 font-mono text-gray-400">({peak.count} seats)</span>}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
