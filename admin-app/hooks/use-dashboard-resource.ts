"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface adminResourceState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useAdminResource<T>(
  loader: () => Promise<T>,
): adminResourceState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const fetchAndApply = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const result = await loader();
      if (id === requestId.current) {
        setData(result);
        setError(null);
      }
    } catch (cause) {
      if (id === requestId.current) {
        setError(cause instanceof Error ? cause.message : String(cause));
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
      }
    }
  }, [loader]);

  useEffect(() => {
    const id = ++requestId.current;
    const run = async () => {
      try {
        const result = await loader();
        if (id === requestId.current) {
          setData(result);
          setError(null);
        }
      } catch (cause) {
        if (id === requestId.current) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
        }
      }
    };
    void run();
    return () => {
      requestId.current += 1;
    };
  }, [loader]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    void fetchAndApply();
  }, [fetchAndApply]);

  return { data, loading, error, reload };
}
