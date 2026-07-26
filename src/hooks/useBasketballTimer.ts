import { useState, useEffect, useRef } from 'react';

interface UseBasketballTimerProps {
  initialDurationMs: number;
  onTick?: (remainingTimeMs: number) => void;
  onTimeOut?: () => void;
}

export function useBasketballTimer({
  initialDurationMs,
  onTick,
  onTimeOut,
}: UseBasketballTimerProps) {
  const [remainingTime, setRemainingTimeState] = useState(initialDurationMs);
  const [isRunning, setIsRunning] = useState(false);

  const requestRef = useRef<number | null>(null);
  const previousTimeRef = useRef<number | null>(null);
  const remainingTimeRef = useRef<number>(initialDurationMs);
  const isRunningRef = useRef<boolean>(false);

  // Ref を状態と同期する
  useEffect(() => {
    remainingTimeRef.current = remainingTime;
  }, [remainingTime]);

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  const setRemainingTime = (timeMs: number) => {
    remainingTimeRef.current = timeMs;
    setRemainingTimeState(timeMs);
  };

  const tick = () => {
    if (!isRunningRef.current) {
      previousTimeRef.current = null;
      return;
    }

    const now = Date.now();
    if (previousTimeRef.current === null) {
      previousTimeRef.current = now;
      requestRef.current = requestAnimationFrame(tick);
      return;
    }

    const elapsed = now - previousTimeRef.current;
    previousTimeRef.current = now;

    const newTime = Math.max(0, remainingTimeRef.current - elapsed);
    setRemainingTime(newTime);
    if (onTick) {
      onTick(newTime);
    }

    if (newTime <= 0) {
      setIsRunning(false);
      previousTimeRef.current = null;
      if (onTimeOut) {
        onTimeOut();
      }
    } else {
      requestRef.current = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    if (isRunning) {
      previousTimeRef.current = Date.now();
      requestRef.current = requestAnimationFrame(tick);
    } else {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
        requestRef.current = null;
      }
      previousTimeRef.current = null;
    }

    return () => {
      if (requestRef.current !== null) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isRunning]);

  const start = () => {
    if (remainingTimeRef.current > 0) {
      setIsRunning(true);
    }
  };

  const stop = () => {
    setIsRunning(false);
  };

  const reset = (durationMs: number) => {
    setIsRunning(false);
    setRemainingTime(durationMs);
  };

  return {
    remainingTime,
    isRunning,
    start,
    stop,
    reset,
    setRemainingTime,
  };
}
