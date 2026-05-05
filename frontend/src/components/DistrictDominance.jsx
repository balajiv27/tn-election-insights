import { useState, useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LabelList,
} from "recharts";
import { ALLIANCES, PARTY_COLORS } from "../constants";

function getAllianceColor(alliance) {
  return ALLIANCES[alliance]?.color || "#6B7280";
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-xs shadow-xl">
      <p className="font-semibold text-white mb-2">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-gray-400">{p.name}</span>
          <span className="font-mono text-white ml-auto">{p.value} seats</span>
        </div>
      ))}
    </div>
  );
}

function DistrictDetailPanel({ district, constituencies }) {
  const sorted = [...constituencies].sort((a, b) => (a.margin ?? Infinity) - (b.margin ?? Infinity));
  return (
    <div className="overflow-x-auto border-t border-border mt-1">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-bg border-b border-border/50">
            <th className="px-3 py-2 text-left text-gray-500">Constituency</th>
            <th className="px-3 py-2 text-left text-gray-500">Winner</th>
            <th className="px-3 py-2 text-left text-gray-500">Party</th>
            <th className="px-3 py-2 text-left text-gray-500">Runner-up</th>
            <th className="px-3 py-2 text-right text-gray-500">Margin</th>
            <th className="px-3 py-2 text-left text-gray-500">Band</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((c, i) => (
            <tr key={c.const_no || i} className="border-b border-border/20 hover:bg-surface/50">
              <td className="px-3 py-2 font-semibold text-gray-100">{c.name}</td>
              <td className="px-3 py-2 text-gray-300">{c.winner_candidate}</td>
              <td className="px-3 py-2">
                <span
                  className="px-1.5 py-0.5 rounded-full text-white text-[10px] font-mono font-semibold"
                  style={{ backgroundColor: PARTY_COLORS[c.winner_party] || "#ADB5BD" }}
                >
                  {c.winner_party}
                </span>
              </td>
              <td className="px-3 py-2 text-gray-500">{c.runner_candidate}</td>
              <td className="px-3 py-2 text-right font-mono">
                <span className={
                  c.margin == null ? "text-gray-600"
                  : c.margin < 1000 ? "text-red-400 font-bold"
                  : c.margin < 5000 ? "text-amber-400"
                  : "text-gray-200"
                }>
                  {c.margin?.toLocaleString() ?? "—"}
                </span>
              </td>
              <td className="px-3 py-2">
                <span className={`text-[10px] font-mono capitalize ${
                  c.margin_band === "razor" ? "text-red-400"
                  : c.margin_band === "tight" ? "text-amber-400"
                  : "text-gray-500"
                }`}>
                  {c.margin_band ?? "—"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DistrictDominance({ constituencies }) {
  const [expandedDistrict, setExpandedDistrict] = useState(null);

  const districtData = useMemo(() => {
    const map = {};
    for (const c of constituencies ?? []) {
      const d = c.district || "Other";
      if (!map[d]) map[d] = [];
      map[d].push(c);
    }

    return Object.entries(map)
      .map(([district, consts]) => {
        const byAlliance = {};
        for (const c of consts) {
          byAlliance[c.alliance] = (byAlliance[c.alliance] || 0) + 1;
        }
        return {
          district,
          consts,
          total: consts.length,
          "DMK+": byAlliance["DMK+"] || 0,
          "TVK": byAlliance["TVK"] || 0,
          "ADMK+": byAlliance["ADMK+"] || 0,
          "Others": byAlliance["Others"] || 0,
        };
      })
      .sort((a, b) => b["DMK+"] - a["DMK+"] || a.district.localeCompare(b.district));
  }, [constituencies]);

  const handleClick = (data) => {
    const d = data?.activePayload?.[0]?.payload?.district;
    if (d) setExpandedDistrict((prev) => (prev === d ? null : d));
  };

  const expanded = expandedDistrict
    ? districtData.find((d) => d.district === expandedDistrict)
    : null;

  return (
    <div className="card">
      <h2 className="section-title mb-1">District Dominance</h2>
      <p className="text-xs text-gray-500 mb-5">Alliance seat share per district, sorted by DMK+ strength. Click a bar to see constituency breakdown.</p>

      <div style={{ height: Math.max(districtData.length * 28 + 60, 300) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={districtData}
            margin={{ top: 0, right: 20, left: 110, bottom: 0 }}
            barCategoryGap="15%"
            barGap={0}
            onClick={handleClick}
            style={{ cursor: "pointer" }}
          >
            <XAxis
              type="number"
              tick={{ fill: "#6B7280", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <YAxis
              type="category"
              dataKey="district"
              tick={{ fill: "#D1D5DB", fontSize: 10 }}
              width={105}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            {["DMK+", "TVK", "ADMK+", "Others"].map((alliance) => (
              <Bar
                key={alliance}
                dataKey={alliance}
                stackId="a"
                fill={getAllianceColor(alliance)}
                opacity={expandedDistrict ? 0.7 : 1}
              >
                {alliance === "DMK+" && (
                  <LabelList
                    dataKey="total"
                    position="right"
                    style={{ fill: "#6B7280", fontSize: 10, fontFamily: "DM Mono, monospace" }}
                    formatter={(v) => v}
                  />
                )}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Expanded district detail */}
      {expanded && (
        <div className="mt-4 rounded-xl border border-border overflow-hidden">
          <div
            className="flex items-center justify-between px-4 py-2 border-b border-border"
            style={{ backgroundColor: `${getAllianceColor(expanded.consts[0]?.alliance)}15` }}
          >
            <span className="font-semibold text-white text-sm">{expanded.district}</span>
            <button
              onClick={() => setExpandedDistrict(null)}
              className="text-gray-500 hover:text-white text-xs"
            >
              ✕ close
            </button>
          </div>
          <DistrictDetailPanel district={expanded.district} constituencies={expanded.consts} />
        </div>
      )}
    </div>
  );
}
