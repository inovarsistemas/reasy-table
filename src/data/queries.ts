/**
 * Consultas ao PDV com React Query. As chaves são a forma de o tempo real (/events) avisar o que ficou
 * velho: ['tables'], ['orders', tipo], ['order', uuid] e ['catalog', ...].
 */
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { useCallback } from 'react';

import { NetworkError } from '@/api/errors';
import { getCategories, getProducts, getTables, type Auth } from '@/api/pdv';
import type { CatalogProduct, CatalogProducts } from '@/api/types';
import { useConnection } from '@/connection/connection-provider';
import { useSession } from '@/session/session-provider';

export const queryKeys = {
  tables: ['tables'] as const,
  orders: (type?: 'mesa' | 'comanda') => (type ? (['orders', type] as const) : (['orders'] as const)),
  order: (uuid: string) => ['order', uuid] as const,
  catalog: ['catalog'] as const,
  categories: ['catalog', 'categories'] as const,
  products: (category: string | undefined, search: string) => ['catalog', 'products', category ?? '', search] as const,
  product: (id: number) => ['catalog', 'product', id] as const,
  /** Fica sob ['catalog']: o catalog.changed também pede as fotos de novo. */
  catalogImage: (catalogVersion: string, kind: 'produtos' | 'grupos', id: number | null) =>
    ['catalog', 'image', catalogVersion, kind, id] as const,
};

/**
 * Endereço + sessionToken, e um executor que manda os 401 para o tratamento central da sessão e, quando o
 * PDV não responde, confere a conexão (é o que acende o aviso "Sem conexão").
 */
export function useAuthed() {
  const { pairing, retry: checkConnection } = useConnection();
  const { sessionToken, handleAuthError } = useSession();
  const host = pairing?.host;
  const port = pairing?.port;

  const run = useCallback(
    async <T>(fn: (auth: Auth) => Promise<T>): Promise<T> => {
      if (!host || !port || !sessionToken) throw new Error('Sem sessão com o PDV.');
      try {
        return await fn({ address: { host, port }, token: sessionToken });
      } catch (e) {
        handleAuthError(e);
        if (e instanceof NetworkError) void checkConnection();
        throw e;
      }
    },
    [host, port, sessionToken, handleAuthError, checkConnection],
  );

  return { ready: !!host && !!port && !!sessionToken, run };
}

/** Mapa de mesas e as configurações do Food. */
export function useTablesQuery() {
  const { ready, run } = useAuthed();
  return useQuery({ queryKey: queryKeys.tables, queryFn: () => run(getTables), enabled: ready });
}

/** Grupos do cardápio e a contagem de "Mais pedidos". Só recarrega quando chega catalog.changed. */
export function useCategoriesQuery() {
  const { ready, run } = useAuthed();
  return useQuery({ queryKey: queryKeys.categories, queryFn: () => run(getCategories), enabled: ready, staleTime: Infinity });
}

/** `category` que traz os mais pedidos, em vez de um grupo. */
export const TOP = 'top';

/** Produtos paginados (100 por página). A busca vai ao PDV, que ignora acento e maiúsculas. */
export function useProductsQuery(category: string | undefined, search: string) {
  const { ready, run } = useAuthed();
  return useInfiniteQuery({
    queryKey: queryKeys.products(category, search),
    queryFn: ({ pageParam }) =>
      run((auth) => getProducts(auth, { category, search: search || undefined, page: pageParam })),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    enabled: ready,
    staleTime: 5 * 60_000,
  });
}

const findProduct = (pages: CatalogProducts[] | undefined, id: number) =>
  pages?.flatMap((p) => p.data).find((p) => p.id === id);

/**
 * Um produto com as perguntas dele. A API não tem rota de um produto só: usa o que a lista já carregou e, sem
 * isso (lista velha ou catálogo que mudou), busca pelo nome: o PDV não procura pelo id.
 * null: não achou. Uma recarga que não acha (ex.: mudou de nome) mantém o que já se sabia, para não sumir com as perguntas.
 */
export function useProductQuery({ id, name }: { id: number; name: string }) {
  const { ready, run } = useAuthed();
  const queryClient = useQueryClient();
  const cached = () => {
    for (const query of queryClient.getQueryCache().findAll({ queryKey: ['catalog', 'products'] })) {
      const product = findProduct((query.state.data as InfiniteData<CatalogProducts> | undefined)?.pages, id);
      if (product && !query.state.isInvalidated) return { product, updatedAt: query.state.dataUpdatedAt };
    }
    return undefined;
  };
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
