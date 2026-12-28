import type { PdvAddress } from '@/api/client';
import type { HealthResponse } from '@/api/types';

import type { Pairing } from './credentials';
import { checkPdv } from './verify';

const LAST_ADDRESS_TIMEOUT_MS = 2_000;

export type FoundPdv = { address: PdvAddress; health: HealthResponse };

/**
 * §6: acha o PDV pareado, parando na primeira tentativa que passar na conferência.
 * Por enquanto só tenta o último endereço salvo; mDNS e a varredura /24 entram na fatia 8.
 */
export async function findPdv(pairing: Pairing): Promise<FoundPdv | null> {
  const last = { host: pairing.host, port: pairing.port };
  const result = await checkPdv(last, pairing, LAST_ADDRESS_TIMEOUT_MS);
  if (result.ok) return { address: last, health: result.health };
  return null;
}
