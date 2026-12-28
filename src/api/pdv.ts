import { BILL_TIMEOUT_MS, LAUNCH_TIMEOUT_MS, request, type PdvAddress } from './client';
import { isApiError, isRetryable } from './errors';
import type {
  BillResponse,
  CatalogCategories,
  CatalogImage,
  CatalogProducts,
  GroupImage,
  LaunchRequest,
  LaunchResponse,
  Order,
  OrdersResponse,
  OrderType,
  ProductImage,
  TablesResponse,
} from './types';
import { LIMITS } from './types';

/** Endereço do PDV e o sessionToken: tudo o que as rotas com login precisam. */
export type Auth = { address: PdvAddress; token: string };

/** GET /v1/catalog/categories */
export function getCategories({ address, token }: Auth) {
  return request<CatalogCategories>(address, '/catalog/categories', { token });
}

/** GET /v1/catalog/products. category: `top`, o nome de um grupo ou ausente (todos). */
export function getProducts(
  { address, token }: Auth,
  params: { category?: string; search?: string; page?: number; perPage?: number },
) {
  return request<CatalogProducts>(address, '/catalog/products', {
    token,
    query: { ...params, perPage: params.perPage ?? LIMITS.perPageMax },
  });
}

/**
 * 404 (produto ou grupo inexistente, ou Reasy ainda sem a rota) e 400 viram "sem foto": o card aparece sem
 * foto em vez de erro.
 */
async function getImage<T extends CatalogImage>({ address, token }: Auth, path: string, noImage: T): Promise<T> {
  try {
    return await request<T>(address, path, { token });
  } catch (e) {
    if (isApiError(e, 'not_found') || isApiError(e, 'validation') || (e as { status?: number }).status === 404) {
      return noImage;
    }
    throw e;
  }
}

/** GET /v1/catalog/products/{id}/image */
export function getProductImage(auth: Auth, productId: number) {
  return getImage<ProductImage>(auth, `/catalog/products/${productId}/image`, {
    productId,
    status: 'none',
    mimeType: null,
    base64: null,
  });
}

/** GET /v1/catalog/groups/{id}/image. O id é o `imageGroupId` de GET /v1/catalog/categories. */
export function getGroupImage(auth: Auth, groupId: number) {
  return getImage<GroupImage>(auth, `/catalog/groups/${groupId}/image`, {
    groupId,
    status: 'none',
    mimeType: null,
    base64: null,
  });
}

/** GET /v1/tables: mapa de mesas e as configurações do Food (abas, mesa na comanda). */
export function getTables({ address, token }: Auth) {
  return request<TablesResponse>(address, '/tables', { token });
}

/** GET /v1/orders: pedidos abertos (mesa e comanda; nunca delivery). */
export function getOrders({ address, token }: Auth, type?: OrderType) {
  return request<OrdersResponse>(address, '/orders', { token, query: { type } });
}

/** GET /v1/orders/{uuid} */
export function getOrder({ address, token }: Auth, uuid: string) {
  return request<Order>(address, `/orders/${encodeURIComponent(uuid)}`, { token });
}

/** Esperas entre os reenvios do lançamento (§10): 1, 2, 4 e 8 s. */
export const LAUNCH_RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000];

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * POST /v1/orders/launch. Sem resposta, timeout ou 503: reenvia com a MESMA Idempotency-Key, e o PDV
 * devolve o resultado do primeiro envio sem duplicar nem reimprimir. 4xx: não reenvia.
 * Gere uma chave nova a cada envio.
 */
export async function launchOrder(
  { address, token }: Auth,
  body: LaunchRequest,
  idempotencyKey: string,
  { delays = LAUNCH_RETRY_DELAYS_MS, sleep = wait }: { delays?: number[]; sleep?: (ms: number) => Promise<void> } = {},
): Promise<LaunchResponse> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await request<LaunchResponse>(address, '/orders/launch', {
        method: 'POST',
        token,
        body,
        headers: { 'Idempotency-Key': idempotencyKey },
        timeoutMs: LAUNCH_TIMEOUT_MS,
      });
    } catch (e) {
      if (!isRetryable(e) || attempt >= delays.length) throw e;
      await sleep(delays[attempt]);
    }
  }
}

/**
 * POST /v1/orders/{uuid}/bill: põe o pedido em "conta" e imprime a conferência. Cada chamada imprime uma via,
 * então nunca reenvia sozinho: sem resposta, quem decide repetir é a pessoa.
 */
export function requestBill({ address, token }: Auth, orderUuid: string) {
  return request<BillResponse>(address, `/orders/${orderUuid}/bill`, {
    method: 'POST',
    token,
    timeoutMs: BILL_TIMEOUT_MS,
  });
}
