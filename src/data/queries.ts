/** Consultas ao PDV com React Query. */
import { keepPreviousData, useInfiniteQuery, useQueries, useQuery, useQueryClient, type InfiniteData, type QueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { ApiError, NetworkError } from '@/api/errors';
import { getCategories, getDevice, getDeviceOrder, getProducts, type Auth } from '@/api/pdv';
import type { CatalogCategories, CatalogProduct, CatalogProducts, DeviceInfo } from '@/api/types';
import { useConnection } from '@/connection/connection-provider';

import { deviceMode, deviceModeLabel } from './device-mode';

export const queryKeys = {
  deviceMode: ['device-mode'] as const,
  deviceOrders: ['device-order'] as const,
  /** null: o pedido da mesa. */
  deviceOrder: (comanda: number | null) => ['device-order', comanda] as const,
  catalog: ['catalog'] as const,
  categories: ['catalog', 'categories'] as const,
  products: (category: string | undefined, search: string) => ['catalog', 'products', category ?? '', search] as const,
  product: (id: number) => ['catalog', 'product', id] as const,
  catalogImage: (catalogVersion: string, kind: 'produtos' | 'grupos', id: number | null) =>
    ['catalog', 'image', catalogVersion, kind, id] as const,
};

/**
 * Endereço + deviceToken, e um executor que manda os 401 para o tratamento central e, quando o PDV não responde,
 * confere a conexão (é o que acende o aviso "Sem conexão").
 */
export function useAuthed() {
  const { pairing, retry: checkConnection, handleAuthError } = useConnection();
  const host = pairing?.host;
  const port = pairing?.port;
  const token = pairing?.deviceToken;

  const run = useCallback(
    async <T>(fn: (auth: Auth) => Promise<T>): Promise<T> => {
      if (!host || !port || !token) throw new Error('Tablet sem pareamento.');
      try {
        return await fn({ address: { host, port }, token });
      } catch (e) {
        handleAuthError(e);
        if (e instanceof NetworkError) void checkConnection();
        throw e;
      }
    },
    [host, port, token, handleAuthError, checkConnection],
  );

  return { ready: !!host && !!port && !!token, run };
}

/** O modo pode mudar no PDV a qualquer hora: confere ao abrir cada tela que depende dele e depois de um 422. */
function useDevice<T>(select: (device: DeviceInfo | null) => T) {
  const { ready, run } = useAuthed();
  const { syncTable } = useConnection();
  return useQuery({
    queryKey: queryKeys.deviceMode,
    queryFn: async () => {
      const device = await run(getDevice);
      if (device) syncTable(device.tableNumber);
      return device;
    },
    enabled: ready,
    refetchOnMount: 'always',
    select,
  });
}

export const useDeviceModeQuery = () => useDevice(deviceMode);
export const useDeviceModeLabel = () => useDevice(deviceModeLabel).data;
/** A loja não aceita pedido pelo tablet: só o cardápio aparece. Enquanto não se sabe, vale que aceita. */
export const useMenuOnly = () => useDeviceModeQuery().data === 'cardapio';

export const ORDER_CHECK_MS = 15_000;

/**
 * O pedido da mesa (comanda null) ou de uma comanda. Sem tempo real: busca ao abrir e repete enquanto está aberto, e o envio já deixa
 * aqui a resposta dele.
 */
export function useDeviceOrderQuery(comanda: number | null, enabled: boolean) {
  const { ready, run } = useAuthed();
  const { syncTable } = useConnection();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.deviceOrder(comanda),
    queryFn: async () => {
      const res = await run((auth) => getDeviceOrder(auth, comanda)).catch((e) => {
        if (e instanceof ApiError && e.status === 422) void queryClient.invalidateQueries({ queryKey: queryKeys.deviceMode });
        throw e;
      });
      // A resposta da troca de mesa pode ter se perdido: vale a mesa que o PDV diz.
      syncTable(res.tableNumber);
      return res;
    },
    enabled: ready && enabled,
    refetchOnMount: 'always',
    // O tablet não recebe avisos do PDV: com a conta aberta, o que o garçom ou o caixa lança chega por aqui.
    refetchInterval: ORDER_CHECK_MS,
  });
}

const CATALOG_CHECK_MS = 60_000;

/**
 * Grupos do cardápio e a contagem de "Mais pedidos". O tablet não recebe avisos do PDV, então confere aqui de tempos
 * em tempos; quando a versão do catálogo ou o número de promoções muda, os produtos recarregam (as fotos já são separadas por versão).
 */
export function useCategoriesQuery() {
  const { ready, run } = useAuthed();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => {
      const before = queryClient.getQueryData<CatalogCategories>(queryKeys.categories);
      const now = await run(getCategories);
      if (before && (before.catalogVersion !== now.catalogVersion || before.promoCount !== now.promoCount)) {
        void queryClient.invalidateQueries({ queryKey: ['catalog', 'products'] });
        void queryClient.invalidateQueries({ queryKey: ['catalog', 'product'] });
      }
      return now;
    },
    enabled: ready,
    staleTime: Infinity,
    refetchInterval: CATALOG_CHECK_MS,
  });
}

/** `category` que traz os mais pedidos, em vez de um grupo. */
export const TOP = 'top';
/** `category` que traz os produtos em promoção hoje. */
export const PROMO = 'promo';

/**
 * Os produtos de cada grupo, na ordem pedida. Só o grupo `at` e os vizinhos carregam; o que já chegou fica. Um grupo vem
 * inteiro (100 por página), no mesmo formato das buscas, para `cachedProduct` achar o produto nos dois.
 */
export function useGroupsProducts(categories: string[], at: number) {
  const { ready, run } = useAuthed();
  return useQueries({
    queries: categories.map((category, i) => ({
      queryKey: queryKeys.products(category, ''),
      queryFn: () =>
        run(async (auth): Promise<InfiniteData<CatalogProducts, number>> => {
          const pages: CatalogProducts[] = [];
          do pages.push(await getProducts(auth, { category, page: pages.length + 1 }));
          while (pages.length < pages[0].totalPages);
          return { pages, pageParams: pages.map((_, n) => n + 1) };
        }),
      enabled: ready && i >= at - 1 && i <= at + 2,
      staleTime: 5 * 60_000,
    })),
  });
}

/** Produtos achados na busca, paginados (100 por página). Quem busca é o PDV, que ignora acento e maiúsculas. */
export function useSearchQuery(search: string) {
  const { ready, run } = useAuthed();
  return useInfiniteQuery({
    queryKey: queryKeys.products(undefined, search),
    queryFn: ({ pageParam }) =>
      run((auth) => getProducts(auth, { search, page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    enabled: ready,
    // Enquanto a busca muda, os resultados de antes ficam na tela em vez de piscar.
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  });
}

const findProduct = (pages: CatalogProducts[] | undefined, id: number) =>
  pages?.flatMap((p) => p.data).find((p) => p.id === id);

/** O produto numa lista já carregada e ainda válida. */
function cachedProduct(queryClient: QueryClient, id: number) {
  for (const query of queryClient.getQueryCache().findAll({ queryKey: ['catalog', 'products'] })) {
    const product = findProduct((query.state.data as InfiniteData<CatalogProducts> | undefined)?.pages, id);
    if (product && !query.state.isInvalidated) return { product, updatedAt: query.state.dataUpdatedAt };
  }
  return undefined;
}

/** Acha um produto só pelo id (é o que o banner traz). A API não tem rota para isso: sem ele à mão, percorre o cardápio. */
export function useFindProduct() {
  const { run } = useAuthed();
  const queryClient = useQueryClient();
  return async (id: number): Promise<CatalogProduct | null> => {
    const known = cachedProduct(queryClient, id);
    if (known) return known.product;
    for (let page = 1; ; page++) {
      const res = await run((auth) => getProducts(auth, { page }));
      const product = findProduct([res], id);
      if (product || page >= res.totalPages) return product ?? null;
    }
  };
}

/** O produto sugerido por outro. Busca ao abrir o outro, para a oferta sair na hora. null: não está no cardápio. */
export function useSuggestedProduct(id: number | null | undefined) {
  const { ready } = useAuthed();
  const findProduct = useFindProduct();
  return useQuery({
    // Embaixo de "product": recarrega junto quando o catálogo muda.
    queryKey: [...queryKeys.product(id ?? 0), 'sugestao'],
    queryFn: () => findProduct(id!),
    enabled: ready && id != null,
    staleTime: 5 * 60_000,
  }).data;
}

/**
 * Um produto com as perguntas dele. A API não tem rota de um produto só: usa o que a lista já carregou e, sem
 * isso (lista velha ou catálogo que mudou), busca pelo nome: o PDV não procura pelo id.
 * null: não achou. Uma recarga que não acha (ex.: mudou de nome) mantém o que já se sabia, para não sumir com as perguntas.
 */
export function useProductQuery({ id, name }: { id: number; name: string }) {
  const { ready, run } = useAuthed();
  const queryClient = useQueryClient();
  const cached = () => cachedProduct(queryClient, id);
  return useQuery<CatalogProduct | null>({
    queryKey: queryKeys.product(id),
    queryFn: () =>
      run(async (auth) => {
        for (let page = 1; ; page++) {
          const res = await getProducts(auth, { search: name, page });
          const product = findProduct([res], id);
          if (product || page >= res.totalPages) {
            return product ?? queryClient.getQueryData<CatalogProduct | null>(queryKeys.product(id)) ?? null;
          }
        }
      }),
    enabled: ready,
    staleTime: 5 * 60_000,
    initialData: () => cached()?.product,
    initialDataUpdatedAt: () => cached()?.updatedAt,
  });
}
