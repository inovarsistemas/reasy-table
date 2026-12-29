/** Envio do pedido para a cozinha (POST /v1/device/order/launch). */
import { useQueryClient } from '@tanstack/react-query';

import { ApiError, isOtherTable } from '@/api/errors';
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
  /** null: foi para a mesa. */
  comanda: number | null;
  at: number;
};
let lastSent: SentOrder | null = null;
export const getLastSent = () => lastSent;

export type SendResult =
  | { kind: 'sent' }
  /** Nada entrou: o pedido continua no tablet. */
  | { kind: 'rejected'; reason: 'product' | 'comanda' | 'other' }
  /** Sem resposta: pode ter chegado ou não. O pedido fica travado para repetir igual. */
  | { kind: 'unknown' }
  /** O aparelho foi revogado: o app já foi para o pareamento. */
  | { kind: 'unpaired' };

export function useSendOrder() {
  const { run } = useAuthed();
  const { tableNumber } = useConnection();
  const queryClient = useQueryClient();

  /** comanda: a que o cliente acabou de ler, ou null no modo mesa. Um envio a confirmar repete a dele. */
  return async (comanda: number | null): Promise<SendResult> => {
    if (tableNumber === null) return { kind: 'unpaired' };
    const { key, body } = cart.startSend(comanda);
    const sentTo = body.comandaNumber ?? null;
    try {
      const res = await run((auth) => launchOrder(auth, body, key, { delays: RETRY_DELAYS_MS }));
      const { sent, kept, unclear } = splitLaunched(cart.get().lines, res.notLaunched ?? []);
      cart.finishSend(kept);
      queryClient.setQueryData<DeviceOrderResponse>(queryKeys.deviceOrder(sentTo), {
        tableNumber,
        order: res.order,
      });
      if (!sent.length) return { kind: 'rejected', reason: 'other' };
      lastSent = { lines: sent, kept, unclear, comanda: sentTo, at: Date.now() };
      return { kind: 'sent' };
    } catch (e) {
      if (!(e instanceof ApiError) || e.status >= 500) return { kind: 'unknown' };
      if (e.status === 401) return { kind: 'unpaired' };
      cart.unlock();
      // Produto que saiu, preço ou pergunta que mudou: recarrega o cardápio para corrigir o item.
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalog });
      // A loja pode ter mudado a forma de trabalho.
      if (e.status === 422) void queryClient.invalidateQueries({ queryKey: queryKeys.deviceMode });
      // O texto do PDV é para a equipe (fala de impressora, caixa): a tela mostra o dela.
      return { kind: 'rejected', reason: isOtherTable(e) ? 'comanda' : e.status === 404 ? 'product' : 'other' };
    }
  };
}
