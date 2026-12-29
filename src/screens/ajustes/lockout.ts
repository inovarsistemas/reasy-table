import { useEffect, useRef, useState } from 'react';

export const TOO_MANY_TRIES = 'Muitas tentativas. Espere 1 minuto.';

/** Segura a tela enquanto as tentativas estão travadas, e avisa quando soltar. `lock(0)` não trava. */
export function useLockout(onRelease: () => void) {
  const [lockedUntil, setLockedUntil] = useState(0);
  const release = useRef(onRelease);
  useEffect(() => {
    release.current = onRelease;
  }, [onRelease]);
  useEffect(() => {
    if (!lockedUntil) return;
    const timer = setTimeout(() => {
      setLockedUntil(0);
      release.current();
    }, lockedUntil - Date.now());
    return () => clearTimeout(timer);
  }, [lockedUntil]);
  return { locked: lockedUntil > 0, lock: setLockedUntil };
}
