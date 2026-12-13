import { useCallback, useEffect, useRef, useState } from 'react';

export interface RestTimer {
  elapsedSeconds: number;
  isRunning: boolean;
  start: () => void;
  stop: () => void;
  reset: () => void;
  getElapsedSeconds: () => number | null;
}

export function useRestTimer(): RestTimer {
  const startedAt = useRef<number | null>(null);
  const stoppedAt = useRef<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const getElapsedSeconds = useCallback((): number | null => {
    if (startedAt.current === null) {
      return null;
    }
    const end = stoppedAt.current ?? Date.now();
    return Math.max(0, Math.floor((end - startedAt.current) / 1000));
  }, []);

  const start = useCallback(() => {
    startedAt.current = Date.now();
    stoppedAt.current = null;
    setElapsedSeconds(0);
    setIsRunning(true);
  }, []);

  const stop = useCallback(() => {
    if (startedAt.current === null || stoppedAt.current !== null) {
      return;
    }
    stoppedAt.current = Date.now();
    setElapsedSeconds(getElapsedSeconds() ?? 0);
    setIsRunning(false);
  }, [getElapsedSeconds]);

  const reset = useCallback(() => {
    startedAt.current = null;
    stoppedAt.current = null;
    setElapsedSeconds(0);
    setIsRunning(false);
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }
    const intervalId = setInterval(() => {
      setElapsedSeconds(getElapsedSeconds() ?? 0);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [getElapsedSeconds, isRunning]);

  return { elapsedSeconds, isRunning, start, stop, reset, getElapsedSeconds };
}
