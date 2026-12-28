/** Senha da Inovar: conferida no aparelho com o hash que veio no pareamento, então funciona sem rede. */
import { verifyArgon2id } from '../../modules/argon2';

import { isLocked, miss, openGate } from './gate';

// Fora do componente: sair da tela e voltar não zera as tentativas.
let gate = openGate;

export type Unlock = { ok: boolean; lockedUntil: number };

export async function checkSupportPassword(hash: string, password: string): Promise<Unlock> {
  if (isLocked(gate, Date.now())) return { ok: false, lockedUntil: gate.lockedUntil };
  const ok = await verifyArgon2id(hash, password);
  gate = ok ? openGate : miss(gate, Date.now());
  return { ok, lockedUntil: gate.lockedUntil };
}
