import { useState, useEffect, useCallback, useRef } from "react";

const AUTO_REFRESH_SECONDS = 300; // 5 minutes

export function useElectionData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [countdown, setCountdown] = useState(AUTO_REFRESH_SECONDS);
  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const countdownRef = useRef(null);

  const resetCountdown = useCallback(() => {
    setCountdown(AUTO_REFRESH_SECONDS);
  }, []);

  const refresh = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);
    resetCountdown();

    try {
      const res = await fetch("/api/results", { signal: abortRef.current.signal });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError("Scrape failed — ECI site may be unavailable");
      }
    } finally {
      setLoading(false);
    }
  }, [resetCountdown]);

  // Auto-refresh every 60s
  useEffect(() => {
    refresh();

    timerRef.current = setInterval(refresh, AUTO_REFRESH_SECONDS * 1000);
    return () => {
      clearInterval(timerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, [refresh]);

  // Countdown ticker
  useEffect(() => {
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? AUTO_REFRESH_SECONDS : prev - 1));
    }, 1000);
    return () => clearInterval(countdownRef.current);
  }, []);

  return { data, loading, error, refresh, countdown };
}
