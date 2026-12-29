/** Só para conferir a senha dos ajustes: o tablet não trabalha com sessão de colaborador. */
import { request, type PdvAddress } from './client';
import type { SessionRequest, SessionResponse } from './types';

/** POST /v1/session (Bearer deviceToken). Sem collaboratorId, o PDV acha o colaborador pela senha. */
export function createSession(address: PdvAddress, deviceToken: string, body: SessionRequest) {
  return request<SessionResponse>(address, '/session', { method: 'POST', token: deviceToken, body });
}

/** DELETE /v1/session (Bearer sessionToken). */
export function deleteSession(address: PdvAddress, sessionToken: string) {
  return request<void>(address, '/session', { method: 'DELETE', token: sessionToken, timeoutMs: 3_000 });
}
