import { useMemo } from "react";
import { ALLIANCES, TOTAL_SEATS, MAJORITY } from "../constants";

function buildAllianceSeats(partyTotals) {
  if (!partyTotals) return [];
  const mappedParties = new Set(Object.values(ALLIANCES).flatMap((a) => a.parties));

  const result = Object.entries(ALLIANCES)
    .filter(([key]) => key !== "Others")
    .map(([key, alliance]) => ({
      key,
      ...alliance,
      seats: alliance.parties.reduce((sum, p) => {
        const pt = partyTotals[p];
        return sum + (pt ? pt.won + pt.leading || pt.total || 0 : 0);
      }, 0),
    }));

  const othersSeats = Object.entries(partyTotals)
    .filter(([p]) => !mappedParties.has(p))
    .reduce((sum, [, s]) => sum + (s.won + s.leading || s.total || 0), 0);

  if (othersSeats > 0) {
    result.push({ key: "Others", ...ALLIANCES.Others, seats: othersSeats });
  }

  return result.sort((a, b) => b.seats - a.seats);
}

export default function ResultsBanner({ partyTotals }) {
  const alliances = useMemo(() => buildAllianceSeats(partyTotals), [partyTotals]);
  const winner = alliances.find((a) => a.seats >= MAJORITY);

  return (
    <div className="rounded-2xl border border-border bg-surface/50 overflow-hidden mb-6">
      {/* Top band */}
      <div className="px-6 py-4 border-b border-border/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono text-emerald-400 bg-emerald-400/10 border border-emerald-400/30 px-2.5 py-1 rounded-full">
            ✓ All 234 seats declared
          </span>
          <h2 className="text-lg font-bold text-white">Tamil Nadu Assembly Election 2026 — Final Results</h2>
        </div>
        {winner && (
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-semibold"
            style={{ backgroundColor: `${winner.color}20`, border: `1px solid ${winner.color}60`, color: winner.color }}
          >
            <span>★</span>
            <span>{winner.label} forms government</span>
          </div>
        )}
      </div>

      {/* Stacked seat bar */}
      <div className="px-6 pt-4 pb-2">
        <div className="relative w-full h-14 rounded-xl overflow-hidden flex">
          {alliances.map((a) =>
            a.seats > 0 ? (
              <div
                key={a.key}
                className="relative flex items-center justify-center overflow-hidden"
                style={{
                  width: `${(a.seats / TOTAL_SEATS) * 100}%`,
                  backgroundColor: a.color,
                  minWidth: a.seats > 0 ? 2 : 0,
                }}
                title={`${a.label}: ${a.seats} seats`}
              >
                {a.seats >= 12 && (
                  <span className="text-white text-xs font-mono font-bold drop-shadow select-none">
                    {a.key} {a.seats}
                  </span>
                )}
              </div>
            ) : null
          )}
          {/* Majority marker */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white/70 z-10 flex flex-col items-center"
            style={{ left: `${(MAJORITY / TOTAL_SEATS) * 100}%` }}
          >
            <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-white/70 mt-0" />
          </div>
        </div>
        <div
          className="text-[10px] text-white/50 font-mono mt-1"
          style={{ paddingLeft: `calc(${(MAJORITY / TOTAL_SEATS) * 100}% - 22px)` }}
        >
          ▲ {MAJORITY} majority
        </div>
      </div>

      {/* Alliance scorecards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border/30 border-t border-border/30">
        {alliances.map((a) => (
          <div
            key={a.key}
            className="flex flex-col gap-1 px-5 py-4"
            style={{ backgroundColor: `${a.color}08` }}
          >
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: a.color }}
              />
              <span className="text-xs text-gray-400 font-medium">{a.label}</span>
              {a.seats >= MAJORITY && (
                <span className="text-[10px] font-semibold text-emerald-400 ml-auto">✓ Majority</span>
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-mono font-bold" style={{ color: a.color }}>
                {a.seats}
              </span>
              <span className="text-xs text-gray-500 font-mono">
                seats · {((a.seats / TOTAL_SEATS) * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
