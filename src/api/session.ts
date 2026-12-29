import { request, type PdvAddress } from './client';
import { ApiError, errorMessage, isApiError } from './errors';
import type { Collaborator, CollaboratorsResponse, SessionRequest, SessionResponse } from './types';

/** Só para abrir os ajustes: o tablet não trabalha com sessão de colaborador. */
/** GET /v1/collaborators (Bearer deviceToken, sem login): colaboradores ativos em ordem de nome. */
export async function listCollaborators(address: PdvAddress, deviceToken: string): Promise<Collaborator[]> {
  const res = await request<CollaboratorsResponse>(address, '/collaborators', { token: deviceToken });
  return res.collaborators;
}

/** POST /v1/session (Bearer deviceToken). */
export function createSession(address: PdvAddress, deviceToken: string, body: Required<SessionRequest>) {
  return request<SessionResponse>(address, '/session', { method: 'POST', token: deviceToken, body });
}

/** DELETE /v1/session (Bearer sessionToken). */
export function deleteSession(address: PdvAddress, sessionToken: string) {
  return request<void>(address, '/session', { method: 'DELETE', token: sessionToken, timeoutMs: 3_000 });
}

/**
 * Mensagem do login. Senha errada, senha de outro colaborador e colaborador inativo chegam
 * todos como 401 invalid_password, e o app mostra só "Senha inválida". O resto (422 sem internet
 * no PDV, rede) vai como o PDV mandou.
 */
export function loginErrorMessage(e: unknown) {
  if (isApiError(e, 'invalid_password')) return 'Senha inválida';
  if (e instanceof ApiError) return e.message;
  return errorMessage(e);
}
