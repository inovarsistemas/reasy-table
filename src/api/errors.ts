/** Códigos de erro da §12 do guia. */
export type ApiErrorCode =
  | 'validation'
  | 'session_invalid'
  | 'device_invalid'
  | 'invalid_password'
  | 'not_found'
  | 'idempotency_conflict'
  | 'business'
  | 'unavailable'
  | 'internal';

/** O PDV respondeu com erro. O `message` vem em pt-BR e deve ser mostrado como está. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode | string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Não houve resposta do PDV: rede fora, endereço errado ou tempo esgotado. */
export class NetworkError extends Error {
  readonly reason: 'timeout' | 'network';

  constructor(reason: 'timeout' | 'network', cause?: unknown) {
    super(reason === 'timeout' ? 'O PDV demorou para responder.' : 'Não foi possível falar com o PDV.');
    this.name = 'NetworkError';
    this.reason = reason;
    if (cause !== undefined) (this as { cause?: unknown }).cause = cause;
  }
}

export function isApiError(e: unknown, code?: ApiErrorCode): e is ApiError {
  return e instanceof ApiError && (code === undefined || e.code === code);
}

/** A comanda está em outra mesa. O PDV usa o mesmo código para toda recusa: só o texto separa. */
export function isOtherTable(e: unknown) {
  return e instanceof ApiError && e.status === 422 && /comanda.*outra mesa/i.test(e.message);
}

/**
 * Pode reenviar? Sem resposta, timeout, 503 e 500 sim (no lançamento, com a mesma chave).
 * 400, 401, 404, 409 e 422 não.
 */
export function isRetryable(e: unknown) {
  if (e instanceof NetworkError) return true;
  return e instanceof ApiError && (e.status === 503 || e.status === 500);
}

/** O PDV respondeu, mas o pareamento não pode ser aceito. A mensagem já vem pronta. */
export class PairingError extends Error {}

/** Mensagem para mostrar na tela. */
export function errorMessage(e: unknown) {
  if (e instanceof ApiError || e instanceof NetworkError || e instanceof PairingError) return e.message;
  return 'Algo deu errado. Tente de novo.';
}
