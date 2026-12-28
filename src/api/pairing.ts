import { request, type PdvAddress } from './client';
import type { PairingQr, PairingRequest, PairingResponse } from './types';

/** POST /v1/pairing (sem auth). */
export function pair(address: PdvAddress, body: Omit<PairingRequest, 'channel'>) {
  return request<PairingResponse>(address, '/pairing', { method: 'POST', body: { ...body, channel: 'tablet' } });
}

/** Lê o conteúdo do QR do PDV. Devolve null se não for um QR de pareamento válido. */
export function parsePairingQr(raw: string): PairingQr | null {
  try {
    const d = JSON.parse(raw) as Partial<PairingQr>;
    const ok =
      d.v === 1 &&
      typeof d.centralId === 'string' &&
      d.centralId.length > 0 &&
      typeof d.host === 'string' &&
      d.host.length > 0 &&
      typeof d.port === 'number' &&
      Number.isInteger(d.port) &&
      d.port > 0 &&
      d.port < 65536 &&
      typeof d.code === 'string' &&
      d.code.length > 0;
    return ok ? (d as PairingQr) : null;
  } catch {
    return null;
  }
}
