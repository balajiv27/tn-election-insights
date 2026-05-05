import { useState, useMemo } from "react";
import { PARTY_COLORS } from "../constants";

const SORT_OPTIONS = [
  { value: "margin_asc", label: "Margin ↑" },
  { value: "margin_desc", label: "Margin ↓" },
  { value: "const_no", label: "Constituency #" },
  { value: "progress_desc", label: "Rounds Done ↓" },
  { value: "name", label: "Name A–Z" },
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

function MiniProgress({ current, total }) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 bg-bg rounded-full h-1.5 overflow-hidden">
        <div
          className="h-full bg-accent/70 rounded-full"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-mono text-gray-400 w-10 text-right">
        {current}/{total}
      </span>
    </div>
  );
}

function rowBg(margin, status) {
  if (status?.toLowerCase().includes("declared")) return "";
  if (margin == null) return "";
  if (margin < 1000) return "bg-red-900/20 border-l-2 border-red-500";
  if (margin < 3000) return "bg-amber-900/15 border-l-2 border-amber-500";
  return "";
}

export default function ConstituencyTable({ constituencies }) {
  const [search, setSearch] = useState("");
  const [partyFilter, setPartyFilter] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState("margin_asc");

  const allParties = useMemo(() => {
    const set = new Set((constituencies ?? []).map((c) => c.leading_party).filter(Boolean));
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
          c.leading_candidate.toLowerCase().includes(q) ||
          c.trailing_candidate.toLowerCase().includes(q)
      );
    }

    if (partyFilter.length > 0) {
      rows = rows.filter((c) => partyFilter.includes(c.leading_party));
    }

    if (statusFilter === "declared") {
      rows = rows.filter((c) => c.status?.toLowerCase().includes("declared"));
    } else if (statusFilter === "progress") {
      rows = rows.filter((c) => !c.status?.toLowerCase().includes("declared"));
    }

    rows.sort((a, b) => {
      switch (sortKey) {
        case "margin_asc":
          return (a.margin ?? Infinity) - (b.margin ?? Infinity);
        case "margin_desc":
          return (b.margin ?? -1) - (a.margin ?? -1);
        case "const_no":
          return a.const_no - b.const_no;
        case "progress_desc":
          return b.round_progress_pct - a.round_progress_pct;
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    return rows;
  }, [constituencies, search, partyFilter, statusFilter, sortKey]);

  const isDeclared = (c) => c.status?.toLowerCase().includes("declared");

  return (
    <div className="card">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h2 className="section-title">All Constituencies</h2>
        <span className="text-xs text-gray-500 font-mono">{sorted.length} shown</span>
      </div>

      {/* Filters */}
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

        <div className="flex items-center gap-1">
          {["all", "declared", "progress"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-colors ${
                statusFilter === s
                  ? "bg-accent text-white"
                  : "bg-bg border border-border text-gray-400 hover:text-white"
              }`}
            >
              {s === "all" ? "All" : s === "declared" ? "✓ Declared" : "⏳ In Progress"}
            </button>
          ))}
        </div>
      </div>

      {/* Party filter pills */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {allParties.map((party) => (
          <button
            key={party}
            onClick={() => toggleParty(party)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono transition-all border"
            style={{
              borderColor: partyFilter.includes(party)
                ? PARTY_COLORS[party] || PARTY_COLORS.OTHER
                : "transparent",
              backgroundColor: partyFilter.includes(party)
                ? `${PARTY_COLORS[party]}33` || "#ADB5BD33"
                : "#1C1F2680",
              color: partyFilter.includes(party) ? "#fff" : "#9CA3AF",
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: PARTY_COLORS[party] || PARTY_COLORS.OTHER }}
            />
            {party}
          </button>
        ))}
        {partyFilter.length > 0 && (
          <button
            onClick={() => setPartyFilter([])}
            className="px-2 py-0.5 text-xs text-gray-500 hover:text-white"
          >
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
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Leading</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Party</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Trailing</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Party</th>
              <th className="px-3 py-2.5 text-right text-xs text-gray-500 font-medium">Margin</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium min-w-[120px]">Rounds</th>
              <th className="px-3 py-2.5 text-left text-xs text-gray-500 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c, i) => (
              <tr
                key={c.const_no || i}
                className={`border-b border-border/50 hover:bg-surface/70 transition-colors ${rowBg(c.margin, c.status)}`}
              >
                <td className="px-3 py-2 text-xs font-mono text-gray-600">{c.const_no}</td>
                <td className="px-3 py-2 text-xs font-semibold text-gray-100">{c.name}</td>
                <td className="px-3 py-2 text-xs text-gray-300 max-w-[160px]">
                  <span className="truncate block">{c.leading_candidate}</span>
                  {c.winner_votes != null && (
                    <span className="font-mono text-gray-500 text-[10px]">
                      ({c.winner_votes.toLocaleString()})
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <PartyPill party={c.leading_party} />
                </td>
                <td className="px-3 py-2 text-xs text-gray-500 max-w-[160px]">
                  <span className="truncate block">{c.trailing_candidate}</span>
                  {c.runner_votes != null && (
                    <span className="font-mono text-gray-600 text-[10px]">
                      ({c.runner_votes.toLocaleString()})
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <PartyPill party={c.trailing_party} />
                </td>
                <td className="px-3 py-2 text-right font-mono text-xs">
                  <span
                    className={
                      c.margin == null
                        ? "text-gray-600"
                        : c.margin < 1000
                        ? "text-red-400 font-bold"
                        : c.margin < 3000
                        ? "text-amber-400 font-semibold"
                        : "text-gray-200"
                    }
                  >
                    {c.margin != null ? c.margin.toLocaleString() : "—"}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <MiniProgress current={c.current_round} total={c.total_rounds} />
                </td>
                <td className="px-3 py-2 text-xs">
                  {isDeclared(c) ? (
                    <span className="text-emerald-400 font-semibold">✓ Declared</span>
                  ) : (
                    <span className="text-amber-400">⏳ In Progress</span>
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
