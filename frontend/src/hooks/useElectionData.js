import { useState, useEffect, useCallback, useRef } from "react";

export function useElectionData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  const refresh = useCallback(async (manual = false) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      if (manual) {
        await fetch("/api/results/refresh", {
          method: "POST",
          signal: abortRef.current.signal,
        });
      }
      const res = await fetch("/api/results", { signal: abortRef.current.signal });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError("Could not load results — ECI site may be unavailable");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Load on mount only — no auto-refresh
  useEffect(() => {
    refresh(false);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [refresh]);

  return { data, loading, error, refresh };
}
