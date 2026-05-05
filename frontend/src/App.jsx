import { useElectionData } from "./hooks/useElectionData";
import PartyBar from "./components/PartyBar";
import AllianceBreakup from "./components/AllianceBreakup";
import AllianceVictoryCards from "./components/AllianceVictoryCards";
import CloseContests from "./components/CloseContests";
import CountingProgress from "./components/CountingProgress";
import ConstituencyTable from "./components/ConstituencyTable";
import DistrictWise from "./components/DistrictWise";
import RefreshButton from "./components/RefreshButton";

function StatCard({ label, value, sub, accent }) {
  return (
    <div className="card flex flex-col gap-1">
      <span className="text-xs text-gray-500 uppercase tracking-wider font-medium">{label}</span>
      <span
        className={`text-4xl font-mono font-bold ${accent ? "text-accent" : "text-white"}`}
      >
        {value}
      </span>
      {sub && <span className="text-xs text-gray-500">{sub}</span>}
    </div>
  );
}

export default function App() {
  const { data, loading, error, refresh, countdown } = useElectionData();

  const closeContestCount = data?.constituencies?.filter((c) => c.is_close_contest).length ?? 0;
  const closeContests = data?.constituencies?.filter((c) => c.is_close_contest) ?? [];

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
        <header className="flex items-start justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Tamil Nadu Elections 2026
              <span className="ml-2 text-accent">— Live Results</span>
            </h1>
            {data?.last_updated && (
              <p className="text-xs text-gray-500 mt-1 font-mono">
                Data as of:{" "}
                {new Date(data.last_updated).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </p>
            )}
          </div>
          <RefreshButton
            onRefresh={refresh}
            loading={loading}
            countdown={countdown}
            lastUpdated={data?.last_updated}
            error={error}
          />
        </header>

        {/* Alliance victory cards — top of page */}
        <div className="mb-6">
          <AllianceVictoryCards partyTotals={data?.party_totals} />
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <StatCard
            label="Results Known"
            value={data?.status_known_count ?? "—"}
            sub={`out of ${data?.total_constituencies ?? 234} constituencies`}
          />
          <StatCard
            label="Counting Progress"
            value={data ? `${data.counting_progress_pct.toFixed(1)}%` : "—"}
            sub="Rounds completed across all seats"
            accent
          />
          <StatCard
            label="Close Contests"
            value={closeContestCount}
            sub="Within 5,000 votes, still counting"
          />
        </div>

        {/* Party tally bar */}
        <div className="mb-6">
          <PartyBar partyTotals={data?.party_totals} />
        </div>

        {/* Alliance breakup */}
        <div className="mb-6">
          <AllianceBreakup partyTotals={data?.party_totals} />
        </div>

        {/* Two-column: close contests + counting gauge */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 mb-6">
          <CloseContests constituencies={closeContests} />
          <CountingProgress
            countingProgressPct={data?.counting_progress_pct}
            partyTotals={data?.party_totals ?? {}}
            constituencies={data?.constituencies ?? []}
          />
        </div>

        {/* District-wise accordion */}
        <div className="mb-6">
          <DistrictWise constituencies={data?.constituencies ?? []} />
        </div>

        {/* Full table */}
        <ConstituencyTable constituencies={data?.constituencies ?? []} />

        {/* Loading overlay */}
        {loading && !data && (
          <div className="fixed inset-0 bg-bg/80 flex items-center justify-center z-50">
            <div className="text-center">
              <svg
                className="w-10 h-10 text-accent animate-spin mx-auto mb-3"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              <p className="text-gray-300 text-sm">Loading live results…</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
