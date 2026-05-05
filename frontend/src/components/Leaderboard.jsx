import { useMemo, useState } from "react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import { ALLIANCES, PARTY_COLORS } from "../constants";

const TABS = [
  { key: "biggest", label: "Biggest Wins" },
  { key: "narrowest", label: "Narrowest Escapes" },
  { key: "votes", label: "Top Vote Getters" },
  { key: "runner", label: "Best 2nd Place" },
];

function getAllianceColor(alliance) {
  return ALLIANCES[alliance]?.color || "#6B7280";
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const c = payload[0].payload;
  return (
    <div className="bg-surface border border-border rounded-lg p-3 text-xs shadow-xl max-w-[220px]">
      <p className="font-semibold text-white mb-1">{c.name}</p>
      <p className="text-gray-400">{c.winner_candidate || c.candidate}</p>
      <p className="text-gray-500">{c.winner_party || c.party}</p>
      {c.margin != null && (
        <p className="text-gray-300 mt-1 font-mono">Margin: <span className="text-white">{c.margin.toLocaleString()}</span></p>
      )}
      {c.winner_votes != null && (
        <p className="text-gray-300 font-mono">Total votes: <span className="text-white">{c.winner_votes.toLocaleString()}</span></p>
      )}
      {c.winner_vote_share != null && (
        <p className="text-gray-500">Vote share: {c.winner_vote_share.toFixed(1)}%</p>
      )}
    </div>
  );
}

export default function Leaderboard({ constituencies, insights }) {
  const [activeTab, setActiveTab] = useState("biggest");

  const datasets = useMemo(() => {
    const all = constituencies ?? [];

    const biggest = [...all]
      .filter((c) => c.margin != null)
      .sort((a, b) => b.margin - a.margin)
      .slice(0, 15);

    const narrowest = [...all]
      .filter((c) => c.margin != null)
      .sort((a, b) => a.margin - b.margin)
      .slice(0, 15);

    const topVotes = [...all]
      .filter((c) => c.winner_votes != null)
      .sort((a, b) => b.winner_votes - a.winner_votes)
      .slice(0, 15);

    // Best 2nd-place: runner-up candidates with highest vote shares (non-winners)
    const runnerUp = [...all]
      .filter((c) => c.runner_votes != null && c.total_votes_cast != null)
      .map((c) => ({
        ...c,
        runner_share: (c.runner_votes / c.total_votes_cast) * 100,
        candidate: c.runner_candidate,
        party: c.runner_party,
        votes: c.runner_votes,
      }))
      .sort((a, b) => b.runner_share - a.runner_share)
      .slice(0, 15);

    return { biggest, narrowest, topVotes, runnerUp };
  }, [constituencies]);

  const getChartData = () => {
    switch (activeTab) {
      case "biggest":
        return {
          data: datasets.biggest.map((c) => ({ ...c, value: c.margin, shortName: c.name.slice(0, 15) })),
          dataKey: "value",
          label: "Win Margin",
          colorBy: "alliance",
        };
      case "narrowest":
        return {
          data: datasets.narrowest.map((c) => ({ ...c, value: c.margin, shortName: c.name.slice(0, 15) })),
          dataKey: "value",
          label: "Win Margin",
          colorBy: "alliance",
        };
      case "votes":
        return {
          data: datasets.topVotes.map((c) => ({ ...c, value: c.winner_votes, shortName: c.name.slice(0, 15) })),
          dataKey: "value",
          label: "Votes",
          colorBy: "alliance",
        };
      case "runner":
        return {
          data: datasets.runnerUp.map((c) => ({ ...c, value: Math.round(c.runner_share * 10) / 10, shortName: c.name.slice(0, 15) })),
          dataKey: "value",
          label: "Runner-up vote share %",
          colorBy: "runner_party",
        };
      default:
        return { data: [], dataKey: "value", label: "", colorBy: "alliance" };
    }
  };

  const { data, dataKey, label, colorBy } = getChartData();

  return (
    <div className="card">
      <h2 className="section-title mb-1">Leaderboard</h2>
      <p className="text-xs text-gray-500 mb-4">Individual constituency and candidate superlatives</p>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-5 border-b border-border pb-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
              activeTab === t.key
                ? "bg-accent text-white"
                : "bg-bg border border-border text-gray-400 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {data.length === 0 ? (
        <p className="text-gray-500 text-sm">No data available for this leaderboard.</p>
      ) : (
        <div style={{ height: Math.max(data.length * 28 + 60, 200) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={data}
              margin={{ top: 0, right: 60, left: 130, bottom: 0 }}
              barCategoryGap="20%"
            >
              <XAxis
                type="number"
                tick={{ fill: "#6B7280", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => {
                  if (activeTab === "runner") return `${v}%`;
                  return v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v;
                }}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                tick={{ fill: "#D1D5DB", fontSize: 10 }}
                width={125}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
              <Bar dataKey={dataKey} name={label} radius={[0, 3, 3, 0]}>
                {data.map((c, i) => (
                  <Cell
                    key={i}
                    fill={
                      colorBy === "runner_party"
                        ? PARTY_COLORS[c.runner_party] || "#6B7280"
                        : getAllianceColor(c.alliance)
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Inline context for runner-up tab */}
      {activeTab === "runner" && data.length > 0 && (
        <p className="text-xs text-gray-600 mt-3">
          These candidates came closest to winning despite losing — ranked by their share of total votes cast in their constituency.
        </p>
      )}
    </div>
  );
}
