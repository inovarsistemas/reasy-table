import { request, type PdvAddress } from './client';
import type { HealthResponse } from './types';

/** GET /v1/health?challenge=<nonce> (sem auth). */
export function getHealth(address: PdvAddress, challenge: string, opts: { timeoutMs?: number; signal?: AbortSignal } = {}) {
  return request<HealthResponse>(address, '/health', { query: { challenge }, ...opts });
}
