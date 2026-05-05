import { useMemo } from "react";
import { ALLIANCES, MARGIN_BANDS, MARGIN_BAND_COLORS, TOTAL_SEATS } from "../constants";

function MiniMarginBar({ wonConsts }) {
  if (!wonConsts?.length) return null;
  const counts = {};
  for (const b of MARGIN_BANDS) counts[b.key] = 0;
  for (const c of wonConsts) counts[c.margin_band] = (counts[c.margin_band] || 0) + 1;
  const total = wonConsts.length;

  return (
    <div className="w-full h-2 rounded-full overflow-hidden flex mt-1">
      {MARGIN_BANDS.map((b) =>
        counts[b.key] > 0 ? (
          <div
            key={b.key}
            className="h-full"
            title={`${b.label}: ${counts[b.key]}`}
            style={{
              width: `${(counts[b.key] / total) * 100}%`,
              backgroundColor: b.color,
            }}
          />
        ) : null
      )}
    </div>
  );
}

function StatRow({ label, value, sub, highlight }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
      <span className="text-xs text-gray-400">{label}</span>
      <div className="text-right">
        <span className={`text-xs font-mono font-semibold ${highlight ? "text-white" : "text-gray-200"}`}>
          {value}
        </span>
        {sub && <span className="text-[10px] text-gray-600 ml-1">{sub}</span>}
      </div>
    </div>
  );
}

function AllianceCard({ allianceKey, alliance, perf, wonConsts }) {
  if (!perf) return null;
  const isWinner = perf.seats_won >= 118;

  return (
    <div
      className="rounded-2xl border p-5 flex flex-col gap-4"
      style={{ borderColor: alliance.borderColor, backgroundColor: alliance.bgColor }}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ backgroundColor: alliance.color }} />
            <p className="text-sm font-semibold text-gray-300">{alliance.label}</p>
          </div>
          <p className="text-5xl font-mono font-bold mt-2" style={{ color: alliance.color }}>
            {perf.seats_won}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">
            seats · {((perf.seats_won / TOTAL_SEATS) * 100).toFixed(1)}% of 234
          </p>
        </div>
        {isWinner && (
          <div
            className="text-xs font-semibold px-2.5 py-1.5 rounded-xl"
            style={{ backgroundColor: `${alliance.color}25`, color: alliance.color, border: `1px solid ${alliance.color}50` }}
          >
            ★ Forms Govt
          </div>
        )}
      </div>

      {/* Margin band bar */}
      <div>
        <p className="text-[10px] text-gray-600 mb-1 uppercase tracking-wide">Win margin distribution</p>
        <MiniMarginBar wonConsts={wonConsts} />
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
          {MARGIN_BANDS.filter((b) => wonConsts?.filter((c) => c.margin_band === b.key).length > 0).map((b) => (
            <span key={b.key} className="text-[10px] font-mono" style={{ color: b.color }}>
              {b.label}: {wonConsts.filter((c) => c.margin_band === b.key).length}
            </span>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="flex flex-col">
        <StatRow
          label="Avg. winning margin"
          value={perf.avg_margin ? Math.round(perf.avg_margin).toLocaleString() : "—"}
          sub="votes"
        />
        {perf.avg_vote_share > 0 && (
          <StatRow label="Avg. winner vote share" value={`${perf.avg_vote_share.toFixed(1)}%`} />
        )}
        <StatRow label="Razor-edge wins (< 1k)" value={perf.razor_wins} highlight={perf.razor_wins > 0} />
        <StatRow label="Close losses (< 5k)" value={perf.close_losses} highlight={perf.close_losses > 0} />
        <StatRow label="Strongholds (> 20k margin)" value={perf.strongholds?.length ?? 0} />
        <StatRow label="Districts dominated (≥ 60%)" value={perf.districts_dominated?.length ?? 0} />
        {allianceKey === "TVK" && (
          <>
            <StatRow label="Finished 2nd" value={perf.runner_up_count ?? 0} sub="seats" />
            <StatRow label="Finished 3rd" value={perf.third_place_count ?? 0} sub="seats" />
          </>
        )}
      </div>
    </div>
  );
}

export default function PartyPerformanceCards({ constituencies, insights }) {
  const alliancePerf = insights?.alliance_performance;

  const wonByAlliance = useMemo(() => {
    const result = {};
    for (const key of ["DMK+", "ADMK+", "TVK"]) {
      result[key] = (constituencies ?? []).filter((c) => c.alliance === key);
    }
    return result;
  }, [constituencies]);

  if (!alliancePerf) {
    return (
      <div className="card">
        <h2 className="section-title mb-3">Alliance Performance Report Cards</h2>
        <p className="text-gray-500 text-sm">Loading performance data…</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="section-title mb-1">Alliance Performance Report Cards</h2>
      <p className="text-xs text-gray-500 mb-5">How each major force performed across the 234 constituencies</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {["DMK+", "TVK", "ADMK+"].map((key) => (
          <AllianceCard
            key={key}
            allianceKey={key}
            alliance={ALLIANCES[key]}
            perf={alliancePerf[key]}
            wonConsts={wonByAlliance[key]}
          />
        ))}
      </div>
    </div>
  );
}
