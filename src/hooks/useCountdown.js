import { useCallback, useEffect, useState } from 'react';

// Đếm ngược theo giây. const [remaining, restart] = useCountdown(59)
export function useCountdown(initial = 0) {
  const [remaining, setRemaining] = useState(initial);

  useEffect(() => {
    if (remaining <= 0) return undefined;
    const t = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [remaining]);

  const restart = useCallback((seconds) => setRemaining(seconds), []);
  return [remaining, restart];
}
