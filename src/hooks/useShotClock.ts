import { useState, useEffect, useRef } from 'react';

interface UseShotClockProps {
  enabled: boolean;
  mainTimerRunning: boolean;
  onViolation?: () => void;
}

export function useShotClock({
  enabled,
  mainTimerRunning,
  onViolation,
}: UseShotClockProps) {
  const [shotTime, setShotTimeState] = useState(24000); // 24秒（ミリ秒単位）
  const isViolationRef = useRef(false);

  const requestRef = useRef<number | null>(null);
  const previousTimeRef = useRef<number | null>(null);
  const shotTimeRef = useRef<number>(24000);
  const mainTimerRunningRef = useRef<boolean>(mainTimerRunning);
  const enabledRef = useRef<boolean>(enabled);

  useEffect(() => {
    shotTimeRef.current = shotTime;
  }, [shotTime]);

  useEffect(() => {
    mainTimerRunningRef.current = mainTimerRunning;
  }, [mainTimerRunning]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const setShotTime = (timeMs: number) => {
    shotTimeRef.current = timeMs;
    setShotTimeState(timeMs);
    isViolationRef.current = false;
  };

  const reset24 = () => {
    setShotTime(24000);
  };

  const reset14 = () => {
    setShotTime(14000);
  };

  const tick = () => {
    if (!mainTimerRunningRef.current || !enabledRef.current) {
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

    const newTime = Math.max(0, shotTimeRef.current - elapsed);
    setShotTime(newTime);

    if (newTime <= 0) {
      previousTimeRef.current = null;
      if (!isViolationRef.current) {
        isViolationRef.current = true;
        if (onViolation) {
          onViolation();
        }
      }
    } else {
      requestRef.current = requestAnimationFrame(tick);
    }
  };

  useEffect(() => {
    if (mainTimerRunning && enabled && shotTime > 0) {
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
  }, [mainTimerRunning, enabled]);

  return {
    shotTime,
    reset24,
    reset14,
    setShotTime,
  };
}
