/** PIN de 4 números que protege os ajustes do tablet (trocar de mesa, de PDV, sair). */
export const PIN_LENGTH = 4;
/** Erros seguidos até travar, e por quanto tempo. */
export const MAX_TRIES = 5;
export const LOCK_MS = 60_000;

export type PinGate = { misses: number; lockedUntil: number };
export const openGate: PinGate = { misses: 0, lockedUntil: 0 };

export const isLocked = (gate: PinGate, now: number) => now < gate.lockedUntil;

/** Confere um PIN digitado. Travado, nem o PIN certo entra. */
export function tryPin(gate: PinGate, typed: string, pin: string, now: number): { ok: boolean; gate: PinGate } {
  if (isLocked(gate, now)) return { ok: false, gate };
  if (typed === pin) return { ok: true, gate: openGate };
  const misses = gate.misses + 1;
  return { ok: false, gate: misses >= MAX_TRIES ? { misses: 0, lockedUntil: now + LOCK_MS } : { misses, lockedUntil: 0 } };
}
