/** Envio do pedido para a cozinha (POST /v1/device/order/launch). */
import { useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/errors';
import { launchOrder } from '@/api/pdv';
import type { DeviceOrderResponse } from '@/api/types';
import { useConnection } from '@/connection/connection-provider';
import { queryKeys, useAuthed } from '@/data/queries';

import { splitLaunched, type Line } from './logic';
import { cart } from './store';

/** Reenvios automáticos quando o PDV não responde. Menos que no app do garçom: o cliente está olhando a tela. */
const RETRY_DELAYS_MS = [1_000, 3_000];

/** O último pedido enviado, para a tela de confirmação. */
export type SentOrder = {
  lines: Line[];
  /** O que o PDV não lançou: continua no pedido em montagem. */
  kept: Line[];
  /** Faltou algo e não deu para saber qual item. */
  unclear: boolean;
  at: number;
};
let lastSent: SentOrder | null = null;
export const getLastSent = () => lastSent;

export type SendResult =
  | { kind: 'sent' }
  /** Nada entrou: o pedido continua no tablet. */
  | { kind: 'rejected'; missingProduct: boolean }
  /** Sem resposta: pode ter chegado ou não. O pedido fica travado para repetir igual. */
  | { kind: 'unknown' }
  /** O aparelho foi revogado: o app já foi para o pareamento. */
  | { kind: 'unpaired' };

export function useSendOrder() {
  const { run } = useAuthed();
  const { tableNumber } = useConnection();
  const queryClient = useQueryClient();

  return async (): Promise<SendResult> => {
    if (tableNumber === null) return { kind: 'unpaired' };
    const { key, body } = cart.startSend();
    try {
      const res = await run((auth) => launchOrder(auth, body, key, { delays: RETRY_DELAYS_MS }));
      const { sent, kept, unclear } = splitLaunched(cart.get().lines, res.notLaunched ?? []);
      cart.finishSend(kept);
      queryClient.setQueryData<DeviceOrderResponse>(queryKeys.deviceOrder, { tableNumber, order: res.order });
      if (!sent.length) return { kind: 'rejected', missingProduct: false };
      lastSent = { lines: sent, kept, unclear, at: Date.now() };
      return { kind: 'sent' };
    } catch (e) {
      if (!(e instanceof ApiError) || e.status >= 500) return { kind: 'unknown' };
      if (e.status === 401) return { kind: 'unpaired' };
      cart.unlock();
      // Produto que saiu, preço ou pergunta que mudou: recarrega o cardápio para corrigir o item.
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalog });
      // O texto do PDV é para a equipe (fala de impressora, caixa): a tela mostra o dela.
      return { kind: 'rejected', missingProduct: e.status === 404 };
    }
  };
}
