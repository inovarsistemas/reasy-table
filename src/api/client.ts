import { ApiError, NetworkError } from './errors';

/** Endereço do PDV na rede local. */
export type PdvAddress = { host: string; port: number };

export const DEFAULT_PORT = 7700;
export const DEFAULT_TIMEOUT_MS = 10_000;
/**
 * POST /v1/orders/launch só responde depois que a cozinha imprime, o que pode levar alguns segundos
 * com muitos pedidos. Timeout ou 503: reenviar com a mesma Idempotency-Key (§10).
 */
export const LAUNCH_TIMEOUT_MS = 35_000;
/** POST /v1/orders/{uuid}/bill também só responde depois de imprimir. */
export const BILL_TIMEOUT_MS = 35_000;

export function baseUrl({ host, port }: PdvAddress) {
  return `http://${host}:${port}/v1`;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'DELETE';
  /** Bearer: deviceToken em /session, sessionToken no resto. Ausente nas rotas "sem auth". */
  token?: string | null;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
};

/**
 * Chamada HTTP ao PDV. Converte a resposta de erro em ApiError (com o `message` do PDV)
 * e a falta de resposta em NetworkError.
 */
export async function request<T>(address: PdvAddress, path: string, opts: RequestOptions = {}): Promise<T> {
  const url = new URL(baseUrl(address) + path);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }

  const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  // Timeout próprio, somado ao sinal de quem chamou (o Hermes não tem AbortSignal.any).
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  opts.signal?.addEventListener('abort', onAbort);

  let res: Response;
  try {
    res = await fetch(url.toString(), {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch (e) {
    if (opts.signal?.aborted) throw e;
    throw new NetworkError(timedOut ? 'timeout' : 'network', e);
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onAbort);
  }

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }

  if (!res.ok) {
    const err = data as { error?: string; message?: string } | undefined;
    throw new ApiError(
      res.status,
      err?.error ?? (res.status >= 500 ? 'internal' : 'unknown'),
      err?.message ?? (res.status >= 500 ? 'Erro no PDV. Tente de novo.' : `Erro ${res.status} do PDV.`),
    );
  }
  return data as T;
}
