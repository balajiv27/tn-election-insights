import { useState, useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ReferenceLine,
} from "recharts";
import { ALLIANCES, PARTY_COLORS } from "../constants";

const TABS = [
  { key: "razor", label: "< 1,000 votes",  threshold: 1000,  color: "#EF4444" },
  { key: "tight", label: "< 5,000 votes",  threshold: 5000,  color: "#F97316" },
];

function getAllianceColor(alliance) {
  return ALLIANCES[alliance]?.color || "#6B7280";
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const c = payload[0].payload;
  const potentialFlip = c.runner_votes != null && c.third_votes != null && c.winner_votes != null
    && c.runner_votes + c.third_votes > c.winner_votes;

  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-xs shadow-xl max-w-[240px]">
      <p className="font-semibold text-white mb-2">{c.name}</p>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getAllianceColor(c.alliance) }} />
          <span className="text-gray-300">{c.winner_candidate}</span>
          <span className="font-mono text-white ml-auto">
            {c.winner_votes?.toLocaleString() ?? "—"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-gray-600" />
          <span className="text-gray-500">{c.runner_candidate}</span>
          <span className="font-mono text-gray-400 ml-auto">
            {c.runner_votes?.toLocaleString() ?? "—"}
          </span>
        </div>
        {c.third_candidate && (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gray-700" />
            <span className="text-gray-600">{c.third_candidate}</span>
            <span className="font-mono text-gray-500 ml-auto">
              {c.third_votes?.toLocaleString() ?? "—"}
            </span>
          </div>
        )}
      </div>
      <div className="mt-2 pt-2 border-t border-white/10">
        <span className="text-gray-400">Margin: </span>
        <span className="font-mono font-bold text-white">{c.margin?.toLocaleString()}</span>
        {c.margin_pct != null && (
          <span className="text-gray-600 ml-1">({c.margin_pct.toFixed(2)}%)</span>
        )}
      </div>
      {potentialFlip && (
        <div className="mt-1.5 text-[10px] font-mono text-orange-400 bg-orange-900/30 px-2 py-1 rounded border border-orange-800">
          ⚡ Runner-up + 3rd-place votes ({(c.runner_votes + c.third_votes).toLocaleString()}) &gt; Winner — potential flip if opposition unified
        </div>
      )}
    </div>
  );
}

export default function RazorEdgeSeats({ constituencies, insights }) {
  const [activeTab, setActiveTab] = useState("razor");
  const tab = TABS.find((t) => t.key === activeTab);

  const filtered = useMemo(() => {
    return (constituencies ?? [])
      .filter((c) => c.margin != null && c.margin < tab.threshold)
      .sort((a, b) => (a.margin ?? 0) - (b.margin ?? 0));
  }, [constituencies, tab]);

  const potentialFlipCount = useMemo(() => {
    return filtered.filter(
      (c) => c.runner_votes != null && c.third_votes != null && c.winner_votes != null
        && c.runner_votes + c.third_votes > c.winner_votes
    ).length;
  }, [filtered]);

  return (
    <div className="card">
      <h2 className="section-title mb-1">Razor-Edge Seats</h2>
      <p className="text-xs text-gray-500 mb-4">Seats decided by the slimmest margins — every vote counted here</p>

      {/* Tabs */}
      <div className="flex gap-2 mb-5">
        {TABS.map((t) => {
          const count = (constituencies ?? []).filter((c) => c.margin != null && c.margin < t.threshold).length;
          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-mono border transition-all"
              style={{
                backgroundColor: activeTab === t.key ? `${t.color}20` : "transparent",
                borderColor: activeTab === t.key ? t.color : "#2A2D35",
                color: activeTab === t.key ? t.color : "#6B7280",
              }}
            >
              <span className="font-bold">{count}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
        {potentialFlipCount > 0 && (
          <div className="ml-auto flex items-center gap-1.5 text-xs text-orange-400 bg-orange-900/20 border border-orange-800 px-3 py-1.5 rounded-lg font-mono">
            <span>⚡</span>
            <span>{potentialFlipCount} potential flips</span>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-500 text-sm">No seats in this margin range.</p>
      ) : (
        <div style={{ height: Math.max(filtered.length * 28 + 60, 200) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={filtered}
              margin={{ top: 0, right: 80, left: 120, bottom: 0 }}
              barCategoryGap="15%"
            >
              <XAxis
                type="number"
                domain={[0, tab.threshold]}
                tick={{ fill: "#6B7280", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => v.toLocaleString()}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fill: "#D1D5DB", fontSize: 10 }}
                width={115}
              />
              <ReferenceLine
                x={Math.round(tab.threshold / 2)}
                stroke="#ffffff15"
                strokeDasharray="3 2"
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey="margin" radius={[0, 3, 3, 0]}>
                {filtered.map((c) => {
                  const isFlip = c.runner_votes != null && c.third_votes != null && c.winner_votes != null
                    && c.runner_votes + c.third_votes > c.winner_votes;
                  return (
                    <Cell
                      key={c.const_no}
                      fill={getAllianceColor(c.alliance)}
                      stroke={isFlip ? "#F97316" : "none"}
                      strokeWidth={isFlip ? 1.5 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
