import { useCallback, useEffect, useState } from 'react';

const SECOND = 1000;

/**
 * A countdown for "wait before trying again" buttons. `start()` begins a countdown of `seconds`;
 * `secondsLeft` is `0` when none is running. It lives in the component, so a reload resets it.
 * @param {number} seconds
 * @returns {{ secondsLeft: number, start: () => void }}
 */
export const useCooldown = (seconds) => {
  const [endsAt, setEndsAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt === null) return undefined;

    const intervalId = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) setEndsAt(null);
    }, SECOND);
    return () => clearInterval(intervalId);
  }, [endsAt]);

  const start = useCallback(() => {
    const current = Date.now();
    setNow(current);
    setEndsAt(current + seconds * SECOND);
  }, [seconds]);

  const secondsLeft = endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / SECOND));
  return { secondsLeft, start };
};
