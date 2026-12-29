/** Quem pode abrir os ajustes: um colaborador, conferido pelo PDV. Se ele não puder conferir, vale a senha da Inovar. */
import type { PdvAddress } from '@/api/client';
import { isApiError } from '@/api/errors';
import { createSession, deleteSession } from '@/api/session';

import { verifyArgon2id } from '../../modules/argon2';

import { isLocked, miss, openGate } from './gate';

// Fora do componente: sair da tela e voltar não zera as tentativas.
let gate = openGate;

export type Unlock = {
  ok: boolean;
  lockedUntil: number;
  /** Por que o PDV não conferiu a senha. Ausente: ele conferiu, ou nem foi consultado. */
  pdvError?: unknown;
};

/** Entra no PDV e sai em seguida: o tablet só precisa saber se a senha está certa. */
async function isCollaborator({ host, port, deviceToken }: PdvAddress & { deviceToken: string }, password: string) {
  const address = { host, port };
  try {
    const { sessionToken } = await createSession(address, deviceToken, { password });
    void deleteSession(address, sessionToken).catch(() => undefined);
    return true;
  } catch (e) {
    if (isApiError(e, 'invalid_password')) return false;
    throw e;
  }
}

/**
 * pdv null: sem pareamento ou sem conexão, então só a senha da Inovar abre. Ela é conferida no aparelho, com o hash do
 * pareamento, e não vale enquanto o PDV confere a dos colaboradores.
 */
export async function checkPassword(
  pdv: (PdvAddress & { deviceToken: string }) | null,
  supportHash: string | null,
  password: string,
): Promise<Unlock> {
  if (isLocked(gate, Date.now())) return { ok: false, lockedUntil: gate.lockedUntil };
  let ok = false;
  let pdvError: unknown;
  let checked = false;
  if (pdv) {
    try {
      ok = await isCollaborator(pdv, password);
      checked = true;
    } catch (e) {
      pdvError = e;
    }
  }
  if (!checked && supportHash) ok = await verifyArgon2id(supportHash, password);
  gate = ok ? openGate : miss(gate, Date.now());
  return { ok, lockedUntil: gate.lockedUntil, pdvError };
}
