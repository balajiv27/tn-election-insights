import { useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  LabelList,
} from "recharts";
import { ALLIANCES, PARTY_COLORS, PARTY_FULL_NAMES } from "../constants";

const TOTAL_SEATS = 234;
const MAJORITY = Math.floor(TOTAL_SEATS / 2) + 1; // 118

function buildAllianceTotals(partyTotals) {
  // Collect parties that are explicitly mapped
  const mappedParties = new Set(
    Object.values(ALLIANCES).flatMap((a) => a.parties)
  );

  // Aggregate stats per named alliance
  const result = Object.entries(ALLIANCES).map(([key, alliance]) => {
    const stats = alliance.parties.reduce(
      (acc, p) => {
        const pt = partyTotals[p] || { won: 0, leading: 0, total: 0 };
        return {
          won: acc.won + pt.won,
          leading: acc.leading + pt.leading,
          total: acc.total + pt.total,
        };
      },
      { won: 0, leading: 0, total: 0 }
    );

    // Build constituent party breakdown (only parties with > 0 seats)
    const breakdown = alliance.parties
      .map((p) => ({ party: p, ...(partyTotals[p] || { won: 0, leading: 0, total: 0 }) }))
      .filter((p) => p.total > 0);

    return { key, ...alliance, ...stats, breakdown };
  });

  // "Others" = everything not in a named alliance
  const othersStats = Object.entries(partyTotals)
    .filter(([p]) => !mappedParties.has(p))
    .reduce(
      (acc, [, s]) => ({
        won: acc.won + s.won,
        leading: acc.leading + s.leading,
        total: acc.total + s.total,
      }),
      { won: 0, leading: 0, total: 0 }
    );

  const othersBreakdown = Object.entries(partyTotals)
    .filter(([p]) => !mappedParties.has(p) && partyTotals[p].total > 0)
    .map(([p, s]) => ({ party: p, ...s }));

  const othersEntry = result.find((r) => r.key === "Others");
  if (othersEntry) {
    Object.assign(othersEntry, othersStats, { breakdown: othersBreakdown });
  }

  return result;
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-sm shadow-xl">
      <p className="font-semibold text-white mb-1">{d.label}</p>
      <p className="text-gray-300">
        Won: <span className="font-mono text-white">{d.won}</span>
      </p>
      <p className="text-gray-300">
        Leading: <span className="font-mono text-white">{d.leading}</span>
      </p>
      <p className="text-gray-300">
        Total:{" "}
        <span className="font-mono font-bold text-accent">{d.total}</span>
      </p>
    </div>
  );
}

function AllianceCard({ alliance, rank }) {
  const { label, color, won, leading, total, breakdown } = alliance;
  const toMajority = Math.max(0, MAJORITY - total);
  const pct = ((total / TOTAL_SEATS) * 100).toFixed(1);

  return (
    <div
      className="rounded-xl border p-4 flex flex-col gap-3"
      style={{ borderColor: `${color}55`, backgroundColor: `${color}0D` }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">
            {label}
          </p>
          <p className="text-4xl font-mono font-bold text-white mt-0.5">
            {total}
          </p>
        </div>
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold text-white flex-shrink-0 mt-1"
          style={{ backgroundColor: color }}
        >
          {rank}
        </div>
      </div>

      {/* Progress bar toward majority */}
      <div>
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span className="font-mono">{pct}% of seats</span>
          {toMajority > 0 ? (
            <span className="font-mono">{toMajority} to majority</span>
          ) : (
            <span className="text-emerald-400 font-semibold">✓ Majority</span>
          )}
        </div>
        <div className="w-full bg-bg rounded-full h-2 overflow-hidden relative">
          {/* Majority marker */}
          <div
            className="absolute top-0 bottom-0 w-px bg-white/30 z-10"
            style={{ left: `${(MAJORITY / TOTAL_SEATS) * 100}%` }}
          />
          {/* Won */}
          <div
            className="h-full absolute left-0 top-0 rounded-full"
            style={{
              width: `${(total / TOTAL_SEATS) * 100}%`,
              backgroundColor: color,
              opacity: 0.9,
            }}
          />
        </div>
      </div>

      {/* Won / Leading split */}
      <div className="flex gap-4 text-xs">
        <div>
          <span className="text-gray-500">Won</span>
          <span className="ml-1.5 font-mono font-bold text-white">{won}</span>
        </div>
        <div>
          <span className="text-gray-500">Leading</span>
          <span className="ml-1.5 font-mono font-bold text-white">{leading}</span>
        </div>
      </div>

      {/* Party breakdown chips */}
      {breakdown.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/5">
          {breakdown.map((p) => (
            <div
              key={p.party}
              className="flex items-center gap-1 bg-bg/60 px-2 py-0.5 rounded-full border border-border"
              title={PARTY_FULL_NAMES[p.party] || p.party}
            >
              <span
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: PARTY_COLORS[p.party] || "#ADB5BD" }}
              />
              <span className="text-xs font-mono text-gray-300">{p.party}</span>
              <span className="text-xs font-mono text-white font-semibold">{p.total}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AllianceBreakup({ partyTotals }) {
  const alliances = useMemo(
    () => buildAllianceTotals(partyTotals ?? {}),
    [partyTotals]
  );

  const sorted = [...alliances].sort((a, b) => b.total - a.total);
  const ranks = Object.fromEntries(sorted.map((a, i) => [a.key, i + 1]));

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h2 className="section-title">Alliance-wise Breakup</h2>
          <p className="text-xs text-gray-500 mt-1">
            Majority mark:{" "}
            <span className="font-mono text-gray-400">{MAJORITY} / {TOTAL_SEATS}</span>
          </p>
        </div>
      </div>

      {/* Stacked bar */}
      <div className="flex w-full h-10 rounded-lg overflow-hidden mb-1">
        {alliances.map((a) =>
          a.total > 0 ? (
            <div
              key={a.key}
              className="relative flex items-center justify-center overflow-hidden transition-all"
              style={{
                width: `${(a.total / TOTAL_SEATS) * 100}%`,
                backgroundColor: a.color,
                minWidth: 4,
              }}
              title={`${a.label}: ${a.total}`}
            >
              {a.total >= 15 && (
                <span className="text-white text-xs font-mono font-bold drop-shadow select-none">
                  {a.key === "Others" ? "Others" : a.key}{" "}
                  <span className="opacity-80">{a.total}</span>
                </span>
              )}
            </div>
          ) : null
        )}
        {/* Remaining uncontested visual gap */}
      </div>

      {/* Majority marker label */}
      <div
        className="text-xs text-gray-500 font-mono mb-6"
        style={{ paddingLeft: `calc(${(MAJORITY / TOTAL_SEATS) * 100}% - 28px)` }}
      >
        ▲ {MAJORITY}
      </div>

      {/* Cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {alliances.map((a) => (
          <AllianceCard key={a.key} alliance={a} rank={ranks[a.key]} />
        ))}
      </div>

      {/* Recharts grouped bar for visual comparison */}
      <div style={{ height: 180 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={alliances}
            margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
            barCategoryGap="30%"
          >
            <XAxis
              dataKey="key"
              tick={{ fill: "#9CA3AF", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              domain={[0, TOTAL_SEATS]}
              ticks={[0, 50, 100, MAJORITY, 150, 200, 234]}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            {/* Reference line for majority */}
            <Bar dataKey="won" name="Won" stackId="a" radius={[0, 0, 0, 0]}>
              {alliances.map((a) => (
                <Cell key={a.key} fill={a.color} fillOpacity={1} />
              ))}
            </Bar>
            <Bar dataKey="leading" name="Leading" stackId="a" radius={[4, 4, 0, 0]}>
              {alliances.map((a) => (
                <Cell key={a.key} fill={a.color} fillOpacity={0.4} />
              ))}
              <LabelList
                dataKey="total"
                position="top"
                style={{ fill: "#D1D5DB", fontSize: 12, fontFamily: "DM Mono, monospace", fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
