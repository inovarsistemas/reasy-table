/** Quem pode abrir os ajustes: um colaborador, conferido pelo PDV, ou a senha da Inovar, conferida no aparelho. */
import type { PdvAddress } from '@/api/client';
import { isApiError } from '@/api/errors';
import { createSession, deleteSession } from '@/api/session';

import { verifyArgon2id } from '../../modules/argon2';

import { isLocked, miss, openGate } from './gate';

// Fora do componente: sair da tela e voltar não zera as tentativas. Vale para as duas senhas juntas.
let gate = openGate;

export type Unlock = { ok: boolean; lockedUntil: number };

async function attempt(verify: () => Promise<boolean>): Promise<Unlock> {
  if (isLocked(gate, Date.now())) return { ok: false, lockedUntil: gate.lockedUntil };
  const ok = await verify();
  gate = ok ? openGate : miss(gate, Date.now());
  return { ok, lockedUntil: gate.lockedUntil };
}

/** Senha da Inovar: usa o hash que veio no pareamento, então funciona sem rede. */
export const checkSupportPassword = (hash: string, password: string) => attempt(() => verifyArgon2id(hash, password));

/**
 * Senha do colaborador: entra no PDV e sai em seguida, porque o tablet só precisa saber se ela está certa. Lança o erro
 * quando o PDV não conseguiu conferir; isso não conta como tentativa.
 */
export const checkCollaboratorPassword = (
  { host, port, deviceToken }: PdvAddress & { deviceToken: string },
  collaboratorId: number,
  password: string,
) =>
  attempt(async () => {
    const address = { host, port };
    try {
      const { sessionToken } = await createSession(address, deviceToken, { collaboratorId, password });
      void deleteSession(address, sessionToken).catch(() => undefined);
      return true;
    } catch (e) {
      if (isApiError(e, 'invalid_password')) return false;
      throw e;
    }
  });
