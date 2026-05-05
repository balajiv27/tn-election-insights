import { useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, LabelList, ReferenceLine,
} from "recharts";
import { ALLIANCES, PARTY_COLORS, PARTY_FULL_NAMES, TOTAL_SEATS, MAJORITY } from "../constants";

function buildAllianceTotals(partyTotals) {
  const mappedParties = new Set(Object.values(ALLIANCES).flatMap((a) => a.parties));

  const result = Object.entries(ALLIANCES).map(([key, alliance]) => {
    const seats = alliance.parties.reduce((sum, p) => {
      const pt = partyTotals[p];
      return sum + (pt ? pt.won + pt.leading || pt.total || 0 : 0);
    }, 0);

    const breakdown = alliance.parties
      .map((p) => ({ party: p, seats: partyTotals[p] ? partyTotals[p].won + partyTotals[p].leading || partyTotals[p].total || 0 : 0 }))
      .filter((p) => p.seats > 0);

    return { key, ...alliance, seats, breakdown };
  });

  const othersSeats = Object.entries(partyTotals)
    .filter(([p]) => !mappedParties.has(p))
    .reduce((sum, [, s]) => sum + (s.won + s.leading || s.total || 0), 0);

  const othersBreakdown = Object.entries(partyTotals)
    .filter(([p]) => !mappedParties.has(p))
    .map(([p, s]) => ({ party: p, seats: s.won + s.leading || s.total || 0 }))
    .filter((p) => p.seats > 0);

  const othersEntry = result.find((r) => r.key === "Others");
  if (othersEntry) Object.assign(othersEntry, { seats: othersSeats, breakdown: othersBreakdown });

  return result.sort((a, b) => b.seats - a.seats);
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-sm shadow-xl">
      <p className="font-semibold text-white mb-1">{d.label}</p>
      <p className="text-gray-300">Seats Won: <span className="font-mono font-bold text-accent">{d.seats}</span></p>
      <p className="text-gray-400 text-xs">{((d.seats / TOTAL_SEATS) * 100).toFixed(1)}% of 234 seats</p>
    </div>
  );
}

function AllianceCard({ alliance }) {
  const { label, color, seats, breakdown } = alliance;
  const pct = ((seats / TOTAL_SEATS) * 100).toFixed(1);
  const hasMajority = seats >= MAJORITY;

  return (
    <div
      className="rounded-xl border p-4 flex flex-col gap-3"
      style={{ borderColor: alliance.borderColor, backgroundColor: alliance.bgColor }}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">{label}</p>
          <p className="text-4xl font-mono font-bold text-white mt-0.5">{seats}</p>
        </div>
        {hasMajority && (
          <span className="text-xs font-semibold px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex-shrink-0 mt-1">
            ✓ Majority
          </span>
        )}
      </div>

      <div>
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span className="font-mono">{pct}% of seats</span>
          <span className="font-mono">{seats} / {TOTAL_SEATS}</span>
        </div>
        <div className="w-full bg-bg rounded-full h-2 overflow-hidden relative">
          <div
            className="absolute top-0 bottom-0 w-px bg-white/30 z-10"
            style={{ left: `${(MAJORITY / TOTAL_SEATS) * 100}%` }}
          />
          <div
            className="h-full absolute left-0 top-0 rounded-full"
            style={{ width: `${(seats / TOTAL_SEATS) * 100}%`, backgroundColor: color }}
          />
        </div>
      </div>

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
              <span className="text-xs font-mono text-white font-semibold">{p.seats}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AllianceBreakup({ partyTotals }) {
  const alliances = useMemo(() => buildAllianceTotals(partyTotals ?? {}), [partyTotals]);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div>
          <h2 className="section-title">Alliance-wise Breakup</h2>
          <p className="text-xs text-gray-500 mt-1">
            Majority mark: <span className="font-mono text-gray-400">{MAJORITY} / {TOTAL_SEATS}</span>
          </p>
        </div>
      </div>

      {/* Stacked proportion bar */}
      <div className="flex w-full h-10 rounded-lg overflow-hidden mb-1">
        {alliances.map((a) =>
          a.seats > 0 ? (
            <div
              key={a.key}
              className="relative flex items-center justify-center overflow-hidden"
              style={{
                width: `${(a.seats / TOTAL_SEATS) * 100}%`,
                backgroundColor: a.color,
                minWidth: 4,
              }}
              title={`${a.label}: ${a.seats}`}
            >
              {a.seats >= 15 && (
                <span className="text-white text-xs font-mono font-bold drop-shadow select-none">
                  {a.key === "Others" ? "Others" : a.key}{" "}
                  <span className="opacity-80">{a.seats}</span>
                </span>
              )}
            </div>
          ) : null
        )}
      </div>

      <div
        className="text-xs text-gray-500 font-mono mb-6"
        style={{ paddingLeft: `calc(${(MAJORITY / TOTAL_SEATS) * 100}% - 28px)` }}
      >
        ▲ {MAJORITY}
      </div>

      {/* Cards grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {alliances.map((a) => (
          <AllianceCard key={a.key} alliance={a} />
        ))}
      </div>

      {/* Bar chart */}
      <div style={{ height: 180 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={alliances} margin={{ top: 4, right: 16, left: 0, bottom: 0 }} barCategoryGap="30%">
            <XAxis dataKey="key" tick={{ fill: "#9CA3AF", fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fill: "#6B7280", fontSize: 11 }} axisLine={false} tickLine={false}
              domain={[0, TOTAL_SEATS]} ticks={[0, 50, MAJORITY, 150, 200, 234]}
            />
            <ReferenceLine y={MAJORITY} stroke="#ffffff30" strokeDasharray="4 2" />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
            <Bar dataKey="seats" name="Seats Won" radius={[4, 4, 0, 0]}>
              {alliances.map((a) => (
                <Cell key={a.key} fill={a.color} />
              ))}
              <LabelList
                dataKey="seats"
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
