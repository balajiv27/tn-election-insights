import { useEffect, useState } from "react";

export default function RefreshButton({ onRefresh, loading, countdown, lastUpdated, error }) {
  const [secondsAgo, setSecondsAgo] = useState(0);

  useEffect(() => {
    if (!lastUpdated) return;
    const interval = setInterval(() => {
      const diff = Math.floor((Date.now() - new Date(lastUpdated).getTime()) / 1000);
      setSecondsAgo(diff);
    }, 1000);
    return () => clearInterval(interval);
  }, [lastUpdated]);

  const formatAgo = (s) => {
    if (s < 60) return `${s}s ago`;
    return `${Math.floor(s / 60)}m ${s % 60}s ago`;
  };

  return (
    <div className="flex flex-col items-end gap-1">
      {error && (
        <div className="bg-red-900/40 border border-red-600 text-red-400 text-xs px-3 py-1 rounded-lg mb-1">
          {error}
        </div>
      )}
      <div className="flex items-center gap-3">
        {lastUpdated && !loading && (
          <span className="text-xs text-gray-500 font-mono">
            Refreshed {formatAgo(secondsAgo)}
          </span>
        )}
        <span className="text-xs text-gray-600 font-mono">
          Next in {countdown}s
        </span>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent/80 active:scale-95 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <svg
            className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          {loading ? "Refreshing…" : "Refresh Data"}
        </button>
      </div>
    </div>
  );
}
