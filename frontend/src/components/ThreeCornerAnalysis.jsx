import { useMemo } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, Legend,
} from "recharts";
import { ALLIANCES, PARTY_COLORS } from "../constants";

function getAllianceColor(alliance) {
  return ALLIANCES[alliance]?.color || "#6B7280";
}

function SpoilerRow({ c }) {
  const tvkVotes = c.third_votes;
  const margin = c.margin;
  const potentialFlip = tvkVotes != null && margin != null && tvkVotes > margin;

  return (
    <tr className="border-b border-border/30 hover:bg-surface/50">
      <td className="px-3 py-2.5 text-xs font-semibold text-gray-100">{c.name}</td>
      <td className="px-3 py-2.5 text-xs">
        <span
          className="px-1.5 py-0.5 rounded-full text-white text-[10px] font-mono font-semibold"
          style={{ backgroundColor: getAllianceColor(c.alliance) }}
        >
          {c.winner_party}
        </span>
        <span className="text-gray-500 text-[10px] ml-1.5">{c.winner_candidate}</span>
      </td>
      <td className="px-3 py-2.5 text-xs font-mono text-right">
        <span className={margin < 1000 ? "text-red-400 font-bold" : margin < 5000 ? "text-amber-400" : "text-gray-200"}>
          {margin?.toLocaleString() ?? "—"}
        </span>
      </td>
      <td className="px-3 py-2.5 text-xs font-mono text-right">
        <span className="text-yellow-400">{tvkVotes?.toLocaleString() ?? "—"}</span>
      </td>
      <td className="px-3 py-2.5 text-xs text-center">
        {potentialFlip ? (
          <span className="text-[10px] font-mono bg-orange-900/40 text-orange-400 border border-orange-800 px-1.5 py-0.5 rounded-full">
            ⚡ Potential flip
          </span>
        ) : (
          <span className="text-gray-700 text-[10px]">—</span>
        )}
      </td>
    </tr>
  );
}

export default function ThreeCornerAnalysis({ constituencies, insights }) {
  const threeCornerSeats = useMemo(() => {
    const ids = new Set(insights?.three_corner_seats ?? []);
    return (constituencies ?? []).filter((c) => ids.has(c.const_no));
  }, [constituencies, insights]);

  // TVK spoiler analysis: TVK finished 3rd AND TVK's votes > winner's margin
  const tvkSpoilerSeats = useMemo(() => {
    return (constituencies ?? [])
      .filter((c) => {
        if (!c.third_party || !c.third_votes || !c.margin) return false;
        const tvkAlliance = (party) => ALLIANCES["TVK"]?.parties.includes(party);
        return tvkAlliance(c.third_party) && c.third_votes > 0;
      })
      .sort((a, b) => {
        // Sort by how dramatically TVK votes exceeded margin (biggest difference first)
        const aDiff = (a.third_votes ?? 0) - (a.margin ?? 999999);
        const bDiff = (b.third_votes ?? 0) - (b.margin ?? 999999);
        return bDiff - aDiff;
      })
      .slice(0, 20);
  }, [constituencies]);

  // Build chart data for 3-corner seats
  const chartData = useMemo(() => {
    return threeCornerSeats
      .map((c) => {
        const candidates = c.all_candidates || [];
        const getVotes = (allKey) => {
          const parties = ALLIANCES[allKey]?.parties || [];
          const cand = candidates.find((cd) => parties.includes(cd.party));
          return cand?.votes ?? 0;
        };
        return {
          name: c.name.length > 14 ? c.name.slice(0, 12) + "…" : c.name,
          fullName: c.name,
          "DMK+": getVotes("DMK+"),
          "TVK": getVotes("TVK"),
          "ADMK+": getVotes("ADMK+"),
          winner: c.alliance,
        };
      })
      .filter((d) => d["DMK+"] + d["TVK"] + d["ADMK+"] > 0)
      .sort((a, b) => {
        // Sort by how close 3rd place was (smallest 3rd-place votes first for visibility)
        const thirdA = Math.min(a["DMK+"], a["TVK"], a["ADMK+"]);
        const thirdB = Math.min(b["DMK+"], b["TVK"], b["ADMK+"]);
        return thirdB - thirdA;
      })
      .slice(0, 30);
  }, [threeCornerSeats]);

  if (threeCornerSeats.length === 0 && tvkSpoilerSeats.length === 0) {
    return (
      <div className="card">
        <h2 className="section-title mb-3">Three-Corner Contest Analysis</h2>
        <p className="text-gray-500 text-sm">
          Detailed candidate-level data required for this analysis.
          This section will populate once constituency detail pages are scraped.
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="section-title mb-1">Three-Corner Contest Analysis</h2>
      <p className="text-xs text-gray-500 mb-5">
        Seats where DMK+, TVK, and ADMK+ all had significant presence (3rd place ≥ 15% vote share)
      </p>

      {/* Section 1: True 3-corner seats */}
      {threeCornerSeats.length > 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <h3 className="text-sm font-semibold text-white">True Three-Corner Contests</h3>
            <span className="text-xs font-mono bg-surface border border-border text-gray-400 px-2 py-0.5 rounded-full">
              {threeCornerSeats.length} seats
            </span>
          </div>

          {chartData.length > 0 && (
            <div style={{ height: Math.max(chartData.length * 24 + 60, 200) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={chartData}
                  margin={{ top: 0, right: 20, left: 90, bottom: 0 }}
                  barCategoryGap="20%"
                  barGap={2}
                >
                  <XAxis
                    type="number"
                    tick={{ fill: "#6B7280", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
                  />
                  <YAxis type="category" dataKey="name" tick={{ fill: "#D1D5DB", fontSize: 10 }} width={85} />
                  <Tooltip
                    formatter={(value, name) => [value?.toLocaleString(), name]}
                    contentStyle={{ backgroundColor: "#1C1F26", border: "1px solid #2A2D35", borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: "#fff", fontWeight: 600 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
                  <Bar dataKey="DMK+" fill={ALLIANCES["DMK+"].color} radius={[0, 2, 2, 0]} />
                  <Bar dataKey="TVK" fill={ALLIANCES["TVK"].color} radius={[0, 2, 2, 0]} />
                  <Bar dataKey="ADMK+" fill={ALLIANCES["ADMK+"].color} radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Section 2: TVK spoiler analysis */}
      {tvkSpoilerSeats.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-3">
            <h3 className="text-sm font-semibold text-white">TVK Vote Impact Analysis</h3>
            <span className="text-xs font-mono bg-surface border border-border text-gray-400 px-2 py-0.5 rounded-full">
              top {tvkSpoilerSeats.length} seats
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Seats where TVK finished 3rd — showing whether TVK votes exceeded the winner's margin (potential spoiler effect).
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-surface border-b border-border">
                  <th className="px-3 py-2.5 text-left text-gray-500 font-medium">Constituency</th>
                  <th className="px-3 py-2.5 text-left text-gray-500 font-medium">Winner</th>
                  <th className="px-3 py-2.5 text-right text-gray-500 font-medium">Win Margin</th>
                  <th className="px-3 py-2.5 text-right text-gray-500 font-medium">
                    <span style={{ color: ALLIANCES["TVK"].color }}>TVK Votes (3rd)</span>
                  </th>
                  <th className="px-3 py-2.5 text-center text-gray-500 font-medium">Impact</th>
                </tr>
              </thead>
              <tbody>
                {tvkSpoilerSeats.map((c, i) => (
                  <SpoilerRow key={c.const_no || i} c={c} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
