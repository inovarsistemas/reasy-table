import { useEffect, useState } from 'react';

/** Valor que só muda depois de `ms` parado: a busca vai ao PDV, e não a cada letra. */
export function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}
