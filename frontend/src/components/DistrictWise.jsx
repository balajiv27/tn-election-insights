import { useState, useMemo } from "react";
import { PARTY_COLORS, MARGIN_BAND_COLORS } from "../constants";

function rowBg(marginBand) {
  if (marginBand === "razor") return "bg-red-900/20";
  if (marginBand === "tight") return "bg-amber-900/10";
  return "";
}

function marginColor(margin) {
  if (margin == null) return "text-gray-600";
  if (margin < 1000) return "text-red-400 font-bold";
  if (margin < 5000) return "text-amber-400";
  return "text-gray-200";
}

function ExpandableDistrict({ district, constituencies, forceOpen }) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = forceOpen || localOpen;

  const partyTally = useMemo(() => {
    const tally = {};
    for (const c of constituencies) {
      tally[c.winner_party] = (tally[c.winner_party] || 0) + 1;
    }
    return Object.entries(tally).sort((a, b) => b[1] - a[1]);
  }, [constituencies]);

  const topParty = partyTally[0]?.[0];

  const sorted = useMemo(
    () => [...constituencies].sort((a, b) => (a.margin ?? Infinity) - (b.margin ?? Infinity)),
    [constituencies]
  );

  const razorCount = constituencies.filter((c) => c.margin_band === "razor").length;
  const tightCount = constituencies.filter((c) => c.margin_band === "tight").length;

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setLocalOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-4 py-3 bg-surface hover:bg-surface/70 transition-colors text-left"
      >
        <svg
          className={`w-4 h-4 text-gray-500 flex-shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <div
          className="w-1.5 h-6 rounded-full flex-shrink-0"
          style={{ backgroundColor: PARTY_COLORS[topParty] || PARTY_COLORS.OTHER }}
        />
        <span className="font-semibold text-white text-sm flex-1">{district}</span>
        <span className="text-xs font-mono text-gray-400 flex-shrink-0">
          {constituencies.length} seats
        </span>
        <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
          {partyTally.slice(0, 5).map(([party, count]) => (
            <span
              key={party}
              className="flex items-center gap-0.5 text-[10px] font-mono text-white px-1.5 py-0.5 rounded-full"
              style={{ backgroundColor: `${PARTY_COLORS[party] || PARTY_COLORS.OTHER}CC` }}
            >
              {party} {count}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 ml-2">
          {razorCount > 0 && (
            <span className="text-[10px] font-mono bg-red-900/40 text-red-400 border border-red-800 px-1.5 py-0.5 rounded-full">
              {razorCount} razor
            </span>
          )}
          {tightCount > 0 && (
            <span className="text-[10px] font-mono bg-amber-900/30 text-amber-400 border border-amber-800 px-1.5 py-0.5 rounded-full">
              {tightCount} tight
            </span>
          )}
        </div>
      </button>

      {open && (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-bg border-b border-border/50">
                <th className="px-3 py-2 text-left text-gray-500 font-medium">#</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Constituency</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Winner</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Party</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Runner-up</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Party</th>
                <th className="px-3 py-2 text-right text-gray-500 font-medium">Margin</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Contest</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c, i) => (
                <tr
                  key={c.const_no || i}
                  className={`border-b border-border/30 hover:bg-surface/50 ${rowBg(c.margin_band)}`}
                >
                  <td className="px-3 py-2 text-gray-600 font-mono">{c.const_no}</td>
                  <td className="px-3 py-2 font-semibold text-gray-100">{c.name}</td>
                  <td className="px-3 py-2 text-gray-300 max-w-[140px]">
                    <span className="truncate block">{c.winner_candidate}</span>
                    {c.winner_votes != null && (
                      <span className="font-mono text-gray-500 text-[10px]">({c.winner_votes.toLocaleString()})</span>
                    )}
                    {c.winner_vote_share != null && (
                      <span className="font-mono text-gray-600 text-[10px] ml-1">{c.winner_vote_share.toFixed(1)}%</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className="text-[10px] font-mono text-white px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ backgroundColor: PARTY_COLORS[c.winner_party] || PARTY_COLORS.OTHER }}
                    >
                      {c.winner_party}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-500 max-w-[140px]">
                    <span className="truncate block">{c.runner_candidate}</span>
                    {c.runner_votes != null && (
                      <span className="font-mono text-gray-600 text-[10px]">({c.runner_votes.toLocaleString()})</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className="text-[10px] font-mono text-white px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ backgroundColor: PARTY_COLORS[c.runner_party] || PARTY_COLORS.OTHER }}
                    >
                      {c.runner_party}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    <span className={marginColor(c.margin)}>
                      {c.margin != null ? c.margin.toLocaleString() : "—"}
                    </span>
                    {c.margin_pct != null && (
                      <span className="text-gray-600 text-[10px] ml-1">({c.margin_pct.toFixed(1)}%)</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {c.margin_band && c.margin_band !== "unknown" && (
                      <span
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold"
                        style={{
                          backgroundColor: `${MARGIN_BAND_COLORS[c.margin_band]}22`,
                          color: MARGIN_BAND_COLORS[c.margin_band],
                          border: `1px solid ${MARGIN_BAND_COLORS[c.margin_band]}55`,
                        }}
                      >
                        {c.margin_band}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function DistrictWise({ constituencies }) {
  const [search, setSearch] = useState("");
  const [expandAll, setExpandAll] = useState(false);

  const grouped = useMemo(() => {
    const map = {};
    for (const c of constituencies ?? []) {
      const d = c.district || "Other";
      if (!map[d]) map[d] = [];
      map[d].push(c);
    }
    return Object.entries(map)
      .filter(([d]) => d.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => a[0].localeCompare(b[0]));
  }, [constituencies, search]);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h2 className="section-title">District-wise Results</h2>
          <p className="text-xs text-gray-500 mt-1">{grouped.length} districts · All 234 seats declared</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Filter district…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-bg border border-border rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-600 outline-none focus:border-accent/60 w-40"
          />
          <button
            onClick={() => setExpandAll((v) => !v)}
            className="text-xs text-accent hover:text-accent/80 underline underline-offset-2 whitespace-nowrap"
          >
            {expandAll ? "Collapse all" : "Expand all"}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {grouped.map(([district, consts]) => (
          <ExpandableDistrict
            key={district}
            district={district}
            constituencies={consts}
            forceOpen={expandAll}
          />
        ))}
      </div>
    </div>
  );
}
