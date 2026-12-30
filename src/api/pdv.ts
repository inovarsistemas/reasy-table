import { LAUNCH_TIMEOUT_MS, request, type PdvAddress } from './client';
import { ApiError, isApiError, isRetryable } from './errors';
import type {
  CatalogCategories,
  CatalogImage,
  CatalogProducts,
  DeviceOrderResponse,
  DeviceImageId,
  DeviceInfo,
  DeviceSettings,
  GroupImage,
  LaunchRequest,
  LaunchResponse,
  ProductImage,
  WaiterCall,
} from './types';
import { LIMITS } from './types';

/** Endereço do PDV e o deviceToken do tablet: tudo o que as rotas precisam. */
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

/** GET /v1/device. null: Reasy ainda sem a rota (404). */
export async function getDevice({ address, token }: Auth): Promise<DeviceInfo | null> {
  try {
    return await request<DeviceInfo>(address, '/device', { token });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** GET /v1/device/order: tudo o que está na mesa ou, com `comanda`, só o que está nela. */
export async function getDeviceOrder({ address, token }: Auth, comanda: number | null) {
  const res = await request<DeviceOrderResponse>(address, '/device/order', {
    token,
    query: comanda === null ? undefined : { comandaNumber: comanda },
  });
  // Nunca mostrar o consumo dos outros como se fosse da comanda lida.
  if (comanda !== null && res.order && (res.order.type !== 'comanda' || res.order.number !== comanda)) {
    throw new Error('O PDV não respondeu pela comanda pedida.');
  }
  return res;
}

/** PUT /v1/device/table. O PDV não pede senha aqui: os ajustes do app pedem antes. */
export function putDeviceTable({ address, token }: Auth, tableNumber: number) {
  return request<{ tableNumber: number }>(address, '/device/table', { method: 'PUT', token, body: { tableNumber } });
}

/** GET /v1/device/settings. null: Reasy ainda sem a rota (404). */
export async function getDeviceSettings({ address, token }: Auth): Promise<DeviceSettings | null> {
  try {
    const s = await request<Partial<DeviceSettings>>(address, '/device/settings', { token });
    // Um cadastro incompleto some da tela, em vez de derrubar o Início.
    return {
      logoImageId: s.logoImageId ?? null,
      wifi: s.wifi?.name ? s.wifi : null,
      openingHours: (s.openingHours ?? []).filter((h) => h.startTime && h.endTime),
      banners: s.banners ?? [],
      waiterOptions: s.waiterOptions ?? [],
      categories: (s.categories ?? []).map((c) => ({ ...c, groups: c.groups ?? [] })),
    };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** GET /v1/device/images/{id}: a logo ou um banner. */
export function getDeviceImage(auth: Auth, id: DeviceImageId) {
  return getImage<CatalogImage>(auth, `/device/images/${encodeURIComponent(id)}`, {
    status: 'none',
    mimeType: null,
    base64: null,
  });
}

/** POST /v1/device/waiter-call. Cada chamada imprime de novo, até o reenvio: não repita sem o cliente pedir. */
export function callWaiter({ address, token }: Auth, call: WaiterCall) {
  return request<unknown>(address, '/device/waiter-call', { method: 'POST', token, body: call });
}

/** Esperas entre os reenvios do lançamento (§10): 1, 2, 4 e 8 s. */
export const LAUNCH_RETRY_DELAYS_MS = [1_000, 2_000, 4_000, 8_000];

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * POST /v1/device/order/launch. Sem resposta, timeout ou 503: reenvia com a MESMA Idempotency-Key, e o PDV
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
      return await request<LaunchResponse>(address, '/device/order/launch', {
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
