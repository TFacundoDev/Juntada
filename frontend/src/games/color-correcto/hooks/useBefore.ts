import { useEffect, useState } from "react";

/**
 * true mientras todavía no llegó `until` (timestamp del servidor o local);
 * se apaga sola en ese momento. null = nunca (sin intro).
 */
export function useBefore(until: number | null): boolean {
  const [, rerender] = useState(0);
  const pending = until != null && Date.now() < until;

  useEffect(() => {
    if (until == null) return;
    const left = until - Date.now();
    if (left <= 0) return;
    const id = setTimeout(() => rerender(n => n + 1), left);
    return () => clearTimeout(id);
  }, [until]);

  return pending;
}
