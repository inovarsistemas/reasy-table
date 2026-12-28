/** Envio do pedido para a cozinha (POST /v1/orders/launch). */
import { useQueryClient } from '@tanstack/react-query';

import { ApiError, errorMessage } from '@/api/errors';
import { launchOrder } from '@/api/pdv';
import { queryKeys, useAuthed } from '@/data/queries';
import { useTable } from '@/table/table-provider';

import type { Line } from './logic';
import { cart } from './store';

/** Reenvios automáticos quando o PDV não responde. Menos que no app do garçom: o cliente está olhando a tela. */
const RETRY_DELAYS_MS = [1_000, 3_000];

/** O último pedido enviado, para a tela de confirmação. */
export type SentOrder = {
  lines: Line[];
  at: number;
  /** false: o pedido está gravado no PDV, mas não saiu (inteiro) na cozinha. */
  printed: boolean;
};
let lastSent: SentOrder | null = null;
export const getLastSent = () => lastSent;

export type SendResult =
  | { kind: 'sent' }
  /** O PDV recusou: nada foi lançado. */
  | { kind: 'rejected'; message: string }
  /** Sem resposta: pode ter chegado ou não. O pedido fica travado para repetir igual. */
  | { kind: 'unknown' }
  /** A sessão caiu: o app já foi para a entrada, e o pedido espera travado. */
  | { kind: 'signed-out' };

export function useSendOrder() {
  const { run } = useAuthed();
  const { number } = useTable();
  const queryClient = useQueryClient();

  return async (): Promise<SendResult> => {
    if (number === null) return { kind: 'signed-out' };
    const { key, body } = cart.startSend(number);
    try {
      const res = await run((auth) => launchOrder(auth, body, key, { delays: RETRY_DELAYS_MS }));
      const { status } = res.production;
      lastSent = { lines: cart.get().lines, at: Date.now(), printed: status !== 'partial' && status !== 'failed' };
      cart.clear();
      queryClient.setQueryData(queryKeys.order(res.order.uuid), res.order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.tables });
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders() });
      return { kind: 'sent' };
    } catch (e) {
      if (!(e instanceof ApiError) || e.status >= 500) return { kind: 'unknown' };
      if (e.status === 401) return { kind: 'signed-out' };
      cart.unlock();
      // Produto que saiu, preço ou pergunta que mudou: recarrega o cardápio para corrigir o item.
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalog });
      return { kind: 'rejected', message: errorMessage(e) };
    }
  };
}
