import { useEffect, useState } from "react";

export function useRetryAfter(query) {
  const retryAfterMs = query.error?.status === 429 ? query.error.retryAfterMs || 0 : 0;
  const observedAt = query.errorUpdatedAt || query.submittedAt || 0;
  const retryAt = observedAt + retryAfterMs;
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!retryAfterMs) return undefined;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= retryAt) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [retryAfterMs, retryAt]);

  const effectiveNow = now || observedAt;
  const remainingMs = retryAfterMs ? Math.max(0, retryAt - effectiveNow) : 0;
  return { remainingMs, remainingSeconds: Math.ceil(remainingMs / 1000) };
}
