import { ed25519 } from '@noble/curves/ed25519.js';

import type { HealthResponse } from '@/api/types';

import { encodeBase64Url } from './base64url';
import { isTrustedHealth } from './verify';

const secret = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
const publicKey = encodeBase64Url(ed25519.getPublicKey(secret));
const centralId = 'b1c5-central';
const nonce = 'nonce-de-teste';

function health(over: Partial<HealthResponse> = {}, signedNonce = nonce, signedCentral = centralId): HealthResponse {
  const signature = encodeBase64Url(ed25519.sign(new TextEncoder().encode(`${signedNonce}.${signedCentral}`), secret));
  return { status: 'ok', apiVersion: 1, centralId, signature, storeName: 'Loja', foodEnabled: true, ...over };
}

describe('isTrustedHealth (§5)', () => {
  it('aceita assinatura válida do PDV pareado', () => {
    expect(isTrustedHealth(health(), nonce, centralId, publicKey)).toBe(true);
  });

  it('rejeita centralId diferente do salvo', () => {
    expect(isTrustedHealth(health({ centralId: 'outro' }), nonce, centralId, publicKey)).toBe(false);
  });

  it('rejeita assinatura de outro nonce (resposta reaproveitada)', () => {
    expect(isTrustedHealth(health({}, 'nonce-antigo'), nonce, centralId, publicKey)).toBe(false);
  });

  it('rejeita assinatura feita por outra chave', () => {
    const other = encodeBase64Url(ed25519.getPublicKey(Uint8Array.from({ length: 32 }, () => 7)));
    expect(isTrustedHealth(health(), nonce, centralId, other)).toBe(false);
  });

  it('rejeita resposta sem assinatura ou com assinatura malformada', () => {
    expect(isTrustedHealth(health({ signature: undefined }), nonce, centralId, publicKey)).toBe(false);
    expect(isTrustedHealth(health({ signature: 'não é base64url' }), nonce, centralId, publicKey)).toBe(false);
  });
});
