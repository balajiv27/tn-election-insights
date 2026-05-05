import { useState, useMemo } from "react";
import { PARTY_COLORS } from "../constants";

function MiniProgress({ current, total }) {
  const pct = total > 0 ? (current / total) * 100 : 0;
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-12 bg-bg rounded-full h-1.5 overflow-hidden flex-shrink-0">
        <div className="h-full bg-accent/60 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-mono text-gray-500">{current}/{total}</span>
    </div>
  );
}

function PartyPill({ party, small }) {
  return (
    <span
      className={`font-mono text-white rounded-full font-semibold ${small ? "text-[10px] px-1.5 py-0.5" : "text-xs px-2 py-0.5"}`}
      style={{ backgroundColor: PARTY_COLORS[party] || PARTY_COLORS.OTHER }}
    >
      {party}
    </span>
  );
}

function rowBg(margin, status) {
  if (status?.toLowerCase().includes("declared")) return "";
  if (margin == null) return "";
  if (margin < 1000) return "bg-red-900/20";
  if (margin < 3000) return "bg-amber-900/10";
  return "";
}

function DistrictRow({ district, constituencies }) {
  const [open, setOpen] = useState(false);

  // District-level stats
  const declared = constituencies.filter((c) =>
    c.status?.toLowerCase().includes("declared")
  ).length;
  const closeCount = constituencies.filter((c) => c.is_close_contest).length;

  // Leading party tally within district
  const partyTally = useMemo(() => {
    const tally = {};
    for (const c of constituencies) {
      tally[c.leading_party] = (tally[c.leading_party] || 0) + 1;
    }
    return Object.entries(tally).sort((a, b) => b[1] - a[1]);
  }, [constituencies]);

  const topParty = partyTally[0]?.[0];

  // Sort constituencies: close contests first, then by margin ascending
  const sorted = useMemo(
    () =>
      [...constituencies].sort((a, b) => {
        if (a.is_close_contest !== b.is_close_contest)
          return a.is_close_contest ? -1 : 1;
        return (a.margin ?? Infinity) - (b.margin ?? Infinity);
      }),
    [constituencies]
  );

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      {/* District header row */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-4 py-3 bg-surface hover:bg-surface/70 transition-colors text-left"
      >
        {/* Expand chevron */}
        <svg
          className={`w-4 h-4 text-gray-500 flex-shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>

        {/* District name + top party color strip */}
        <div
          className="w-1.5 h-6 rounded-full flex-shrink-0"
          style={{ backgroundColor: PARTY_COLORS[topParty] || PARTY_COLORS.OTHER }}
        />
        <span className="font-semibold text-white text-sm flex-1">{district}</span>

        {/* Seat count */}
        <span className="text-xs font-mono text-gray-400 flex-shrink-0">
          {constituencies.length} seats
        </span>

        {/* Party tally pills */}
        <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
          {partyTally.slice(0, 4).map(([party, count]) => (
            <span
              key={party}
              className="flex items-center gap-0.5 text-[10px] font-mono text-white px-1.5 py-0.5 rounded-full"
              style={{ backgroundColor: `${PARTY_COLORS[party] || PARTY_COLORS.OTHER}CC` }}
            >
              {party} {count}
            </span>
          ))}
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-2 flex-shrink-0 ml-2">
          {closeCount > 0 && (
            <span className="text-[10px] font-mono bg-red-900/40 text-red-400 border border-red-800 px-1.5 py-0.5 rounded-full">
              {closeCount} close
            </span>
          )}
          <span className="text-[10px] font-mono text-gray-500">
            {declared}/{constituencies.length} done
          </span>
        </div>
      </button>

      {/* Expanded constituency table */}
      {open && (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-bg border-b border-border/50">
                <th className="px-3 py-2 text-left text-gray-500 font-medium">#</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Constituency</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Leading</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Party</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Trailing</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Party</th>
                <th className="px-3 py-2 text-right text-gray-500 font-medium">Margin</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Rounds</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c, i) => (
                <tr
                  key={c.const_no || i}
                  className={`border-b border-border/30 hover:bg-surface/50 ${rowBg(c.margin, c.status)}`}
                >
                  <td className="px-3 py-2 text-gray-600 font-mono">{c.const_no}</td>
                  <td className="px-3 py-2 font-semibold text-gray-100">{c.name}</td>
                  <td className="px-3 py-2 text-gray-300 max-w-[140px]">
                    <span className="truncate block">{c.leading_candidate}</span>
                    {c.winner_votes != null && (
                      <span className="font-mono text-gray-500 text-[10px]">({c.winner_votes.toLocaleString()})</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <PartyPill party={c.leading_party} small />
                  </td>
                  <td className="px-3 py-2 text-gray-500 max-w-[140px]">
                    <span className="truncate block">{c.trailing_candidate}</span>
                    {c.runner_votes != null && (
                      <span className="font-mono text-gray-600 text-[10px]">({c.runner_votes.toLocaleString()})</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <PartyPill party={c.trailing_party} small />
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    <span
                      className={
                        c.margin == null
                          ? "text-gray-600"
                          : c.margin < 1000
                          ? "text-red-400 font-bold"
                          : c.margin < 3000
                          ? "text-amber-400"
                          : "text-gray-200"
                      }
                    >
                      {c.margin != null ? c.margin.toLocaleString() : "—"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <MiniProgress current={c.current_round} total={c.total_rounds} />
                  </td>
                  <td className="px-3 py-2">
                    {c.status?.toLowerCase().includes("declared") ? (
                      <span className="text-emerald-400 font-semibold">✓</span>
                    ) : (
                      <span className="text-amber-400">⏳</span>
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

  // Group by district, sort by district name
  const grouped = useMemo(() => {
    const map = {};
    for (const c of constituencies ?? []) {
      const d = c.district || "Other";
      if (!map[d]) map[d] = [];
      map[d].push(c);
    }
    return Object.entries(map)
      .filter(([d]) =>
        d.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => a[0].localeCompare(b[0]));
  }, [constituencies, search]);

  const totalDistricts = grouped.length;
  const otherCount = grouped.find(([d]) => d === "Other")?.[1]?.length ?? 0;

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div>
          <h2 className="section-title">District-wise Results</h2>
          <p className="text-xs text-gray-500 mt-1">
            {totalDistricts} districts
            {otherCount > 0 && (
              <span className="ml-1 text-amber-600">· {otherCount} unmatched</span>
            )}
          </p>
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

// Wrapper to support forceOpen without breaking local toggle state
function ExpandableDistrict({ district, constituencies, forceOpen }) {
  const [localOpen, setLocalOpen] = useState(false);
  const open = forceOpen || localOpen;

  const declared = constituencies.filter((c) =>
    c.status?.toLowerCase().includes("declared")
  ).length;
  const closeCount = constituencies.filter((c) => c.is_close_contest).length;

  const partyTally = useMemo(() => {
    const tally = {};
    for (const c of constituencies) {
      tally[c.leading_party] = (tally[c.leading_party] || 0) + 1;
    }
    return Object.entries(tally).sort((a, b) => b[1] - a[1]);
  }, [constituencies]);

  const topParty = partyTally[0]?.[0];

  const sorted = useMemo(
    () =>
      [...constituencies].sort((a, b) => {
        if (a.is_close_contest !== b.is_close_contest) return a.is_close_contest ? -1 : 1;
        return (a.margin ?? Infinity) - (b.margin ?? Infinity);
      }),
    [constituencies]
  );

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
          {closeCount > 0 && (
            <span className="text-[10px] font-mono bg-red-900/40 text-red-400 border border-red-800 px-1.5 py-0.5 rounded-full">
              {closeCount} close
            </span>
          )}
          <span className="text-[10px] font-mono text-gray-500">
            {declared}/{constituencies.length} done
          </span>
        </div>
      </button>

      {open && (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-bg border-b border-border/50">
                <th className="px-3 py-2 text-left text-gray-500 font-medium">#</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Constituency</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Leading</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Party</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Trailing</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Party</th>
                <th className="px-3 py-2 text-right text-gray-500 font-medium">Margin</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Rounds</th>
                <th className="px-3 py-2 text-left text-gray-500 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c, i) => (
                <tr
                  key={c.const_no || i}
                  className={`border-b border-border/30 hover:bg-surface/50 ${rowBg(c.margin, c.status)}`}
                >
                  <td className="px-3 py-2 text-gray-600 font-mono">{c.const_no}</td>
                  <td className="px-3 py-2 font-semibold text-gray-100">{c.name}</td>
                  <td className="px-3 py-2 text-gray-300 max-w-[140px]">
                    <span className="truncate block">{c.leading_candidate}</span>
                    {c.winner_votes != null && (
                      <span className="font-mono text-gray-500 text-[10px]">({c.winner_votes.toLocaleString()})</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className="text-[10px] font-mono text-white px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ backgroundColor: PARTY_COLORS[c.leading_party] || PARTY_COLORS.OTHER }}
                    >
                      {c.leading_party}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-gray-500 max-w-[140px]">
                    <span className="truncate block">{c.trailing_candidate}</span>
                    {c.runner_votes != null && (
                      <span className="font-mono text-gray-600 text-[10px]">({c.runner_votes.toLocaleString()})</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className="text-[10px] font-mono text-white px-1.5 py-0.5 rounded-full font-semibold"
                      style={{ backgroundColor: PARTY_COLORS[c.trailing_party] || PARTY_COLORS.OTHER }}
                    >
                      {c.trailing_party}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right font-mono">
                    <span
                      className={
                        c.margin == null ? "text-gray-600"
                        : c.margin < 1000 ? "text-red-400 font-bold"
                        : c.margin < 3000 ? "text-amber-400"
                        : "text-gray-200"
                      }
                    >
                      {c.margin != null ? c.margin.toLocaleString() : "—"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <div className="w-10 bg-bg rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-accent/60 rounded-full"
                          style={{
                            width: `${c.total_rounds > 0 ? (c.current_round / c.total_rounds) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <span className="text-gray-500 font-mono">
                        {c.current_round}/{c.total_rounds}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    {c.status?.toLowerCase().includes("declared") ? (
                      <span className="text-emerald-400 font-semibold">✓</span>
                    ) : (
                      <span className="text-amber-400">⏳</span>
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
