import { useState } from "react";
import { useElectionData } from "./hooks/useElectionData";
import ResultsBanner from "./components/ResultsBanner";
import MarginSpectrum from "./components/MarginSpectrum";
import ThreeCornerAnalysis from "./components/ThreeCornerAnalysis";
import PartyPerformanceCards from "./components/PartyPerformanceCards";
import RazorEdgeSeats from "./components/RazorEdgeSeats";
import DistrictDominance from "./components/DistrictDominance";
import PartyBar from "./components/PartyBar";
import AllianceBreakup from "./components/AllianceBreakup";
import Leaderboard from "./components/Leaderboard";
import VoteShareDistribution from "./components/VoteShareDistribution";
import DistrictWise from "./components/DistrictWise";
import ConstituencyTable from "./components/ConstituencyTable";
import RefreshButton from "./components/RefreshButton";

export default function App() {
  const { data, loading, error, refresh } = useElectionData();
  const [bandFilter, setBandFilter] = useState(null);
  const constituencies = data?.constituencies ?? [];

  // When MarginSpectrum emits a band click, filter the table below
  const filteredConstituencies = bandFilter
    ? constituencies.filter((c) => c.margin_band === bandFilter)
    : constituencies;

  return (
    <div className="min-h-screen bg-bg text-white relative overflow-x-hidden">
      {/* Tamil Nadu silhouette watermark */}
      <div
        className="fixed inset-0 pointer-events-none select-none opacity-[0.025] flex items-center justify-center"
        aria-hidden
      >
        <svg viewBox="0 0 300 500" className="w-[340px] h-[540px]" fill="currentColor">
          <path d="M140 10 C120 20 100 40 90 70 C80 100 75 130 70 160 C60 200 50 240 55 280 C60 310 70 330 60 360 C50 390 30 410 20 440 C15 455 25 470 40 475 C60 480 80 470 100 460 C120 450 145 445 160 460 C175 475 170 495 185 498 C200 500 210 490 215 475 C220 460 210 445 215 430 C220 415 235 410 245 395 C260 375 265 350 255 330 C245 310 230 300 235 280 C240 260 260 250 265 230 C270 210 255 195 250 175 C245 155 255 135 250 115 C245 95 230 80 220 65 C210 50 195 35 180 20 C168 10 152 5 140 10Z" />
        </svg>
      </div>

      <div className="relative max-w-[1440px] mx-auto px-6 py-6">
        {/* Header */}
        <header className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Tamil Nadu Elections 2026
              <span className="ml-2 text-emerald-400">— Final Results</span>
            </h1>
            {data?.last_updated && (
              <p className="text-xs text-gray-500 mt-1 font-mono">
                Data as of:{" "}
                {new Date(data.last_updated).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>
          <RefreshButton
            onRefresh={refresh}
            loading={loading}
            lastUpdated={data?.last_updated}
            error={error}
          />
        </header>

        {/* 1. Final results hero */}
        <ResultsBanner partyTotals={data?.party_totals} />

        {/* 2. Margin spectrum — all 234 seats */}
        <div className="mb-6">
          <MarginSpectrum
            constituencies={constituencies}
            onBandFilter={(band) => setBandFilter(band)}
          />
        </div>

        {/* 3. Three-corner contest analysis */}
        <div className="mb-6">
          <ThreeCornerAnalysis constituencies={constituencies} insights={data?.insights} />
        </div>

        {/* 4. Alliance performance report cards */}
        <div className="mb-6">
          <PartyPerformanceCards constituencies={constituencies} insights={data?.insights} />
        </div>

        {/* 5. Razor-edge seats */}
        <div className="mb-6">
          <RazorEdgeSeats constituencies={constituencies} insights={data?.insights} />
        </div>

        {/* 6. District dominance stacked bar */}
        <div className="mb-6">
          <DistrictDominance constituencies={constituencies} />
        </div>

        {/* 7. Party & alliance tally (classic views, simplified) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <PartyBar partyTotals={data?.party_totals} />
          <AllianceBreakup partyTotals={data?.party_totals} />
        </div>

        {/* 8. Leaderboard */}
        <div className="mb-6">
          <Leaderboard constituencies={constituencies} insights={data?.insights} />
        </div>

        {/* 9. Vote share distribution */}
        <div className="mb-6">
          <VoteShareDistribution constituencies={constituencies} />
        </div>

        {/* 10. District-wise accordion (detailed view) */}
        <div className="mb-6">
          <DistrictWise constituencies={constituencies} />
        </div>

        {/* 11. Full constituency table */}
        <ConstituencyTable
          constituencies={bandFilter ? filteredConstituencies : constituencies}
        />

        {/* Band filter notice */}
        {bandFilter && (
          <div className="mt-4 flex items-center gap-3 text-sm text-gray-400">
            <span className="text-gray-500">Table filtered to:</span>
            <span className="text-white font-mono capitalize">{bandFilter}</span>
            <span className="text-gray-600">margin band</span>
            <button
              onClick={() => setBandFilter(null)}
              className="text-accent text-xs underline underline-offset-2 ml-2"
            >
              clear filter
            </button>
          </div>
        )}

        {/* Loading overlay */}
        {loading && !data && (
          <div className="fixed inset-0 bg-bg/80 flex items-center justify-center z-50">
            <div className="text-center">
              <svg
                className="w-10 h-10 text-accent animate-spin mx-auto mb-3"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-gray-300 text-sm">Loading results…</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
