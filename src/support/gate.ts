/** Limite de tentativas de senha dos ajustes: o tablet fica na mão do cliente. */
export const MAX_TRIES = 5;
export const LOCK_MS = 60_000;

export type Gate = { misses: number; lockedUntil: number };
export const openGate: Gate = { misses: 0, lockedUntil: 0 };

export const isLocked = (gate: Gate, now: number) => now < gate.lockedUntil;

/** Mais um erro. No limite, trava por LOCK_MS. */
export function miss(gate: Gate, now: number): Gate {
  const misses = gate.misses + 1;
  return misses >= MAX_TRIES ? { misses: 0, lockedUntil: now + LOCK_MS } : { misses, lockedUntil: 0 };
}
