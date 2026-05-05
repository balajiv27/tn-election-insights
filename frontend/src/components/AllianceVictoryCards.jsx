import { useMemo } from "react";
import { ALLIANCES, PARTY_COLORS, PARTY_FULL_NAMES } from "../constants";

const MAJORITY = 118;

function buildAllianceWins(partyTotals) {
  const mappedParties = new Set(
    Object.values(ALLIANCES).flatMap((a) => a.parties)
  );

  const cards = Object.entries(ALLIANCES).map(([key, alliance]) => {
    const partyBreakdown = alliance.parties
      .map((p) => ({
        party: p,
        won: partyTotals[p]?.won ?? 0,
        leading: partyTotals[p]?.leading ?? 0,
        total: partyTotals[p]?.total ?? 0,
      }))
      .filter((p) => p.total > 0)
      .sort((a, b) => b.total - a.total);

    const won = partyBreakdown.reduce((s, p) => s + p.won, 0);
    const leading = partyBreakdown.reduce((s, p) => s + p.leading, 0);
    const total = won + leading;

    return { key, ...alliance, won, leading, total, partyBreakdown };
  });

  // Others catch-all
  const othersCard = cards.find((c) => c.key === "Others");
  if (othersCard) {
    const othersBreakdown = Object.entries(partyTotals)
      .filter(([p]) => !mappedParties.has(p))
      .map(([p, s]) => ({ party: p, ...s }))
      .filter((p) => p.total > 0)
      .sort((a, b) => b.total - a.total);
    const won = othersBreakdown.reduce((s, p) => s + p.won, 0);
    const leading = othersBreakdown.reduce((s, p) => s + p.leading, 0);
    Object.assign(othersCard, {
      won, leading, total: won + leading, partyBreakdown: othersBreakdown,
    });
  }

  return cards.sort((a, b) => b.total - a.total);
}

export default function AllianceVictoryCards({ partyTotals }) {
  const alliances = useMemo(
    () => buildAllianceWins(partyTotals ?? {}),
    [partyTotals]
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {alliances.map((alliance) => {
        const toMajority = Math.max(0, MAJORITY - alliance.total);
        const isMajority = alliance.total >= MAJORITY;

        return (
          <div
            key={alliance.key}
            className="rounded-xl border p-4 relative overflow-hidden"
            style={{
              borderColor: `${alliance.color}44`,
              background: `linear-gradient(135deg, ${alliance.color}12 0%, transparent 60%)`,
            }}
          >
            {/* Majority badge */}
            {isMajority && (
              <div
                className="absolute top-3 right-3 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: alliance.color }}
              >
                MAJORITY
              </div>
            )}

            {/* Alliance name */}
            <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">
              {alliance.label}
            </p>

            {/* Big total */}
            <div className="flex items-end gap-3 mb-3">
              <span className="text-5xl font-mono font-bold text-white leading-none">
                {alliance.total}
              </span>
              <div className="pb-1 text-xs text-gray-500">
                <div>
                  <span className="font-mono font-semibold text-white">{alliance.won}</span>{" "}
                  won
                </div>
                <div>
                  <span className="font-mono text-gray-300">{alliance.leading}</span>{" "}
                  leading
                </div>
              </div>
            </div>

            {/* Majority progress bar */}
            <div className="mb-3">
              <div className="flex justify-between text-[10px] font-mono text-gray-500 mb-1">
                <span>to majority ({MAJORITY})</span>
                {toMajority > 0 ? (
                  <span className="text-gray-400">{toMajority} more</span>
                ) : (
                  <span style={{ color: alliance.color }}>✓ reached</span>
                )}
              </div>
              <div className="w-full h-1.5 bg-bg rounded-full overflow-hidden relative">
                {/* majority marker */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-white/20 z-10"
                  style={{ left: "100%" }}
                />
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min((alliance.total / MAJORITY) * 100, 100)}%`,
                    backgroundColor: alliance.color,
                  }}
                />
              </div>
            </div>

            {/* Party breakdown inside the box */}
            {alliance.partyBreakdown.length > 0 && (
              <div className="border-t pt-2.5 space-y-1.5" style={{ borderColor: `${alliance.color}22` }}>
                {alliance.partyBreakdown.map((p) => (
                  <div key={p.party} className="flex items-center gap-2">
                    <span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: PARTY_COLORS[p.party] || PARTY_COLORS.OTHER }}
                    />
                    <span
                      className="text-[10px] font-mono text-gray-400 flex-1 truncate"
                      title={PARTY_FULL_NAMES[p.party] || p.party}
                    >
                      {p.party}
                    </span>
                    {/* Won + leading split */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {p.won > 0 && (
                        <span
                          className="text-[10px] font-mono font-bold text-white px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: `${PARTY_COLORS[p.party] || PARTY_COLORS.OTHER}99` }}
                        >
                          {p.won}✓
                        </span>
                      )}
                      {p.leading > 0 && (
                        <span
                          className="text-[10px] font-mono text-gray-300 px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: `${PARTY_COLORS[p.party] || PARTY_COLORS.OTHER}33` }}
                        >
                          {p.leading}↑
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
