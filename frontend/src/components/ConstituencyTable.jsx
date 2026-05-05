import { useState, useMemo } from "react";
import { PARTY_COLORS, MARGIN_BAND_COLORS, MARGIN_BANDS } from "../constants";

const SORT_OPTIONS = [
  { value: "margin_asc",   label: "Margin ↑ (narrowest first)" },
  { value: "margin_desc",  label: "Margin ↓ (biggest first)" },
  { value: "const_no",     label: "Constituency #" },
  { value: "vote_share",   label: "Vote Share ↓" },
  { value: "name",         label: "Name A–Z" },
];

function PartyPill({ party }) {
  return (
    <span
      className="px-2 py-0.5 rounded-full text-xs font-mono text-white font-semibold"
      style={{ backgroundColor: PARTY_COLORS[party] || PARTY_COLORS.OTHER }}
    >
      {party}
    </span>
  );
}

function marginColor(margin) {
  if (margin == null) return "text-gray-600";
  if (margin < 1000) return "text-red-400 font-bold";
  if (margin < 5000) return "text-amber-400 font-semibold";
  return "text-gray-200";
}

function rowBg(marginBand) {
  if (marginBand === "razor") return "bg-red-900/20 border-l-2 border-red-500";
  if (marginBand === "tight") return "bg-amber-900/15 border-l-2 border-amber-500";
  return "";
}

export default function ConstituencyTable({ constituencies }) {
  const [search, setSearch] = useState("");
  const [partyFilter, setPartyFilter] = useState([]);
  const [bandFilter, setBandFilter] = useState("all");
  const [sortKey, setSortKey] = useState("margin_asc");

  const allParties = useMemo(() => {
    const set = new Set((constituencies ?? []).map((c) => c.winner_party).filter(Boolean));
    return [...set].sort();
  }, [constituencies]);

  const toggleParty = (party) => {
    setPartyFilter((prev) =>
      prev.includes(party) ? prev.filter((p) => p !== party) : [...prev, party]
    );
  };

  const sorted = useMemo(() => {
    let rows = [...(constituencies ?? [])];

    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.winner_candidate || "").toLowerCase().includes(q) ||
          (c.runner_candidate || "").toLowerCase().includes(q)
      );
    }

    if (partyFilter.length > 0) {
      rows = rows.filter((c) => partyFilter.includes(c.winner_party));
    }

    if (bandFilter !== "all") {
      rows = rows.filter((c) => c.margin_band === bandFilter);
    }

    rows.sort((a, b) => {
      switch (sortKey) {
        case "margin_asc":  return (a.margin ?? Infinity) - (b.margin ?? Infinity);
        case "margin_desc": return (b.margin ?? -1) - (a.margin ?? -1);
        case "const_no":    return a.const_no - b.const_no;
        case "vote_share":  return (b.winner_vote_share ?? 0) - (a.winner_vote_share ?? 0);
        case "name":        return a.name.localeCompare(b.name);
        default:            return 0;
      }
    });

    return rows;
  }, [constituencies, search, partyFilter, bandFilter, sortKey]);

  return (
    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h2 className="section-title">All Constituencies</h2>
        <span className="text-xs text-gray-500 font-mono">{sorted.length} shown</span>
      </div>

      {/* Search + sort */}
      <div className="flex flex-wrap gap-3 mb-4">
        <input
          type="text"
          placeholder="Search constituency or candidate…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-bg border border-border rounded-lg px-3 py-1.5 text-sm text-white placeholder-gray-600 outline-none focus:border-accent/60 w-64"
        />
        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value)}
          className="bg-bg border border-border rounded-lg px-3 py-1.5 text-sm text-gray-300 outline-none focus:border-accent/60"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Margin band filter */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <button
          onClick={() => setBandFilter("all")}
          className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
            bandFilter === "all" ? "bg-accent text-white" : "bg-bg border border-border text-gray-400 hover:text-white"
          }`}
        >
          All margins
        </button>
        {MARGIN_BANDS.map((b) => (
          <button
            key={b.key}
            onClick={() => setBandFilter(b.key)}
            className="px-2.5 py-1 rounded-lg text-xs font-mono transition-all border"
            style={{
              backgroundColor: bandFilter === b.key ? `${b.color}33` : "transparent",
              borderColor: bandFilter === b.key ? b.color : "#2A2D35",
              color: bandFilter === b.key ? b.color : "#9CA3AF",
            }}
          >
            {b.label}
          </button>
        ))}
      </div>

      {/* Party filter pills */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {allParties.map((party) => (
          <button
            key={party}
            onClick={() => toggleParty(party)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono transition-all border"
            style={{
              borderColor: partyFilter.includes(party) ? PARTY_COLORS[party] || PARTY_COLORS.OTHER : "transparent",
              backgroundColor: partyFilter.includes(party) ? `${PARTY_COLORS[party]}33` : "#1C1F2680",
              color: partyFilter.includes(party) ? "#fff" : "#9CA3AF",
            }}
          >
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PARTY_COLORS[party] || PARTY_COLORS.OTHER }} />
            {party}
          </button>
        ))}
        {partyFilter.length > 0 && (
          <button onClick={() => setPartyFilter([])} className="px-2 py-0.5 text-xs text-gray-500 hover:text-white">
            clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-surface border-b border-border">
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium w-10">#</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Constituency</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Winner</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Party</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Runner-up</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Party</th>
              <th className="px-3 py-2.5 text-right text-xs text-gray-500 font-medium">Margin</th>
              <th className="px-3 py-2.5 text-right text-xs text-gray-500 font-medium">Vote%</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Contest</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c, i) => (
              <tr
                key={c.const_no || i}
                className={`border-b border-border/50 hover:bg-surface/70 transition-colors ${rowBg(c.margin_band)}`}
              >
                <td className="px-3 py-2 text-xs font-mono text-gray-600">{c.const_no}</td>
                <td className="px-3 py-2 text-xs font-semibold text-gray-100">{c.name}</td>
                <td className="px-3 py-2 text-xs text-gray-300 max-w-[160px]">
                  <span className="truncate block">{c.winner_candidate}</span>
                  {c.winner_votes != null && (
                    <span className="font-mono text-gray-500 text-[10px]">({c.winner_votes.toLocaleString()})</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <PartyPill party={c.winner_party} />
                </td>
                <td className="px-3 py-2 text-xs text-gray-500 max-w-[160px]">
                  <span className="truncate block">{c.runner_candidate}</span>
                  {c.runner_votes != null && (
                    <span className="font-mono text-gray-600 text-[10px]">({c.runner_votes.toLocaleString()})</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <PartyPill party={c.runner_party} />
                </td>
                <td className="px-3 py-2 text-right font-mono text-xs">
                  <div className={marginColor(c.margin)}>
                    {c.margin != null ? c.margin.toLocaleString() : "—"}
                  </div>
                  {c.margin_pct != null && (
                    <div className="text-gray-600 text-[10px]">{c.margin_pct.toFixed(1)}%</div>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono text-xs text-gray-400">
                  {c.winner_vote_share != null ? `${c.winner_vote_share.toFixed(1)}%` : "—"}
                </td>
                <td className="px-3 py-2">
                  {c.margin_band && c.margin_band !== "unknown" && (
                    <span
                      className="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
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
    </div>
  );
}
