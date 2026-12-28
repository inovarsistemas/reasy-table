import { ed25519 } from '@noble/curves/ed25519.js';
import { getRandomBytes } from 'expo-crypto';

import type { PdvAddress } from '@/api/client';
import { getHealth } from '@/api/health';
import type { HealthResponse } from '@/api/types';

import { decodeBase64Url, encodeBase64Url } from './base64url';

/** 32 bytes aleatórios em base64url sem padding. Um novo a cada conferência. */
export function newNonce() {
  return encodeBase64Url(getRandomBytes(32));
}

/**
 * §5: o PDV assina os bytes UTF-8 de "<nonce>.<centralId>" com Ed25519.
 * Só passa se o centralId for o salvo e a assinatura conferir com a chave pública do pareamento.
 */
export function isTrustedHealth(health: HealthResponse, nonce: string, centralId: string, centralPublicKey: string) {
  if (health.centralId !== centralId || !health.signature) return false;
  try {
    const message = new TextEncoder().encode(`${nonce}.${centralId}`);
    return ed25519.verify(decodeBase64Url(health.signature), message, decodeBase64Url(centralPublicKey));
  } catch {
    return false;
  }
}

export type CheckResult =
  | { ok: true; health: HealthResponse }
  | { ok: false; reason: 'untrusted' | 'unreachable'; error?: unknown };

/** Confere se no endereço está o PDV pareado. Nenhum token é enviado aqui. */
export async function checkPdv(
  address: PdvAddress,
  trust: { centralId: string; centralPublicKey: string },
  timeoutMs: number,
): Promise<CheckResult> {
  const nonce = newNonce();
  try {
    const health = await getHealth(address, nonce, { timeoutMs });
    return isTrustedHealth(health, nonce, trust.centralId, trust.centralPublicKey)
      ? { ok: true, health }
      : { ok: false, reason: 'untrusted' };
  } catch (error) {
    return { ok: false, reason: 'unreachable', error };
  }
}
