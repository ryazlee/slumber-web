import { useEffect, useState } from 'react';
import { ADMIN_SEARCH_DEBOUNCE_MS } from '../lib/adminSearch';

export function useDebouncedValue<T>(
  value: T,
  delayMs = ADMIN_SEARCH_DEBOUNCE_MS,
  /** When this key changes, `value` is applied immediately instead of waiting out the delay. */
  immediateKey?: string,
): T {
  const [debounced, setDebounced] = useState(value);
  const [seenKey, setSeenKey] = useState(immediateKey);

  if (immediateKey !== seenKey) {
    setSeenKey(immediateKey);
    setDebounced(value);
  }

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  if (immediateKey !== seenKey) return value;
  return debounced;
}
