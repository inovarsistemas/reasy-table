/**
 * Consultas ao PDV com React Query. As chaves são a forma de o tempo real (/events) avisar o que ficou
 * velho: ['tables'], ['orders', tipo], ['order', uuid] e ['catalog', ...].
 */
import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';

import { NetworkError } from '@/api/errors';
import { getTables, type Auth } from '@/api/pdv';
import { useConnection } from '@/connection/connection-provider';
import { useSession } from '@/session/session-provider';

export const queryKeys = {
  tables: ['tables'] as const,
  orders: (type?: 'mesa' | 'comanda') => (type ? (['orders', type] as const) : (['orders'] as const)),
  order: (uuid: string) => ['order', uuid] as const,
  catalog: ['catalog'] as const,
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
