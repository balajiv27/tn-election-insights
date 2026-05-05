import { useMemo, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
  ReferenceLine, ReferenceArea,
} from "recharts";
import { ALLIANCES, MARGIN_BANDS, MARGIN_BAND_COLORS } from "../constants";

function getAllianceColor(alliance) {
  return ALLIANCES[alliance]?.color || "#6B7280";
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const c = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-xs shadow-xl max-w-[220px]">
      <p className="font-semibold text-white mb-1">{c.name}</p>
      <p className="text-gray-400">{c.winner_candidate}</p>
      <p className="text-gray-500 mb-1">
        <span
          className="inline-block px-1.5 py-0.5 rounded text-white text-[10px] mr-1"
          style={{ backgroundColor: getAllianceColor(c.alliance) }}
        >
          {c.winner_party}
        </span>
        {c.alliance !== c.winner_party && <span className="text-gray-600">({c.alliance})</span>}
      </p>
      <p className="text-gray-300 font-mono">
        Margin: <span className="text-white font-bold">{c.margin?.toLocaleString()}</span>
        {c.margin_pct != null && <span className="text-gray-500 ml-1">({c.margin_pct.toFixed(1)}%)</span>}
      </p>
      {c.winner_vote_share != null && (
        <p className="text-gray-500">Winner share: {c.winner_vote_share.toFixed(1)}%</p>
      )}
      <p className="text-gray-600 capitalize mt-1">{c.margin_band} contest</p>
    </div>
  );
}

export default function MarginSpectrum({ constituencies, onBandFilter }) {
  const [activeBand, setActiveBand] = useState(null);

  const sorted = useMemo(() => {
    return [...(constituencies ?? [])]
      .filter((c) => c.margin != null)
      .sort((a, b) => (a.margin ?? 0) - (b.margin ?? 0));
  }, [constituencies]);

  // Band summary stats
  const bandStats = useMemo(() => {
    const stats = {};
    for (const b of MARGIN_BANDS) {
      const consts = sorted.filter((c) => c.margin_band === b.key);
      const byAlliance = {};
      for (const c of consts) {
        byAlliance[c.alliance] = (byAlliance[c.alliance] || 0) + 1;
      }
      stats[b.key] = { count: consts.length, color: b.color, label: b.label, byAlliance };
    }
    return stats;
  }, [sorted]);

  const handleBandClick = (band) => {
    const next = activeBand === band ? null : band;
    setActiveBand(next);
    onBandFilter?.(next);
  };

  return (
    <div className="card">
      <div className="mb-5">
        <h2 className="section-title">Margin Spectrum — All 234 Seats</h2>
        <p className="text-xs text-gray-500 mt-1">Each bar is one constituency, sorted narrowest to largest win. Click a band to filter the table below.</p>
      </div>

      {/* Band summary pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {MARGIN_BANDS.map((b) => {
          const stat = bandStats[b.key] || { count: 0 };
          const isActive = activeBand === b.key;
          return (
            <button
              key={b.key}
              onClick={() => handleBandClick(b.key)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono border transition-all"
              style={{
                backgroundColor: isActive ? `${b.color}25` : `${b.color}0D`,
                borderColor: isActive ? b.color : `${b.color}40`,
                color: isActive ? b.color : `${b.color}CC`,
                transform: isActive ? "scale(1.02)" : "scale(1)",
              }}
            >
              <span className="font-bold text-sm">{stat.count}</span>
              <span className="opacity-80">{b.label}</span>
              {isActive && <span className="ml-1 text-[10px] opacity-60">✕ clear</span>}
            </button>
          );
        })}
      </div>

      {/* Mountain range chart */}
      <div style={{ height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sorted}
            margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
            barCategoryGap={0}
            barGap={0}
          >
            <XAxis dataKey="name" hide />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
            />
            {/* Margin band reference areas */}
            <ReferenceArea y1={0} y2={1000} fill="#EF444408" />
            <ReferenceArea y1={1000} y2={5000} fill="#F9731608" />
            <ReferenceArea y1={5000} y2={15000} fill="#EAB30808" />
            <ReferenceArea y1={15000} y2={30000} fill="#22C55E08" />
            {/* Reference lines at band thresholds */}
            <ReferenceLine y={1000} stroke="#EF444440" strokeDasharray="3 2" />
            <ReferenceLine y={5000} stroke="#F9731640" strokeDasharray="3 2" />
            <ReferenceLine y={15000} stroke="#EAB30840" strokeDasharray="3 2" />
            <ReferenceLine y={30000} stroke="#22C55E40" strokeDasharray="3 2" />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <Bar dataKey="margin" radius={[1, 1, 0, 0]} maxBarSize={8}>
              {sorted.map((c) => (
                <Cell
                  key={c.const_no}
                  fill={getAllianceColor(c.alliance)}
                  opacity={activeBand && c.margin_band !== activeBand ? 0.2 : 0.9}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Band breakdown by alliance */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-2">
        {MARGIN_BANDS.map((b) => {
          const stat = bandStats[b.key] || { count: 0, byAlliance: {} };
          return (
            <div
              key={b.key}
              className="rounded-lg p-3 cursor-pointer transition-all"
              style={{
                backgroundColor: `${b.color}0D`,
                border: `1px solid ${activeBand === b.key ? b.color : b.color + "30"}`,
              }}
              onClick={() => handleBandClick(b.key)}
            >
              <p className="text-xs font-semibold mb-1" style={{ color: b.color }}>{b.label}</p>
              <p className="text-xl font-mono font-bold text-white">{stat.count}</p>
              <div className="mt-2 space-y-0.5">
                {Object.entries(stat.byAlliance || {})
                  .sort((a, b) => b[1] - a[1])
                  .map(([alliance, count]) => (
                    <div key={alliance} className="flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: ALLIANCES[alliance]?.color || "#6B7280" }}
                      />
                      <span className="text-[10px] font-mono text-gray-500">{alliance}</span>
                      <span className="text-[10px] font-mono text-gray-300 ml-auto">{count}</span>
                    </div>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
