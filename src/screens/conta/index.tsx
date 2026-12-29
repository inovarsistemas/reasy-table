import { useState } from 'react';
import { View } from 'react-native';

import type { Order } from '@/api/types';
import { ComandaScanner } from '@/comanda/scanner';
import { Button } from '@/components/button';
import { IconTile } from '@/components/icon-tile';
import { LoadState } from '@/components/load-state';
import { closeOrder } from '@/components/order/drawer';
import { DrawerFrame, DrawerTotal } from '@/components/order/drawer-frame';
import { ThemedText } from '@/components/themed-text';
import { useDeviceModeQuery, useDeviceOrderQuery } from '@/data/queries';
import { spacing } from '@/theme';
import { brl, itemsLabel } from '@/utils/format';
import { useWaiterCall } from '@/waiter/call';

import { ItemCard } from './item-card';

/**
 * O consumo da mesa ou, quando o PDV usa comandas, só o da comanda que o cliente ler. Inclui o que o garçom ou o caixa
 * lançou. Abre no mesmo painel do carrinho e busca de novo a cada abertura; fechar esquece a comanda.
 */
export function Conta({ initialComanda }: { initialComanda: number | null }) {
  const mode = useDeviceModeQuery();
  const [read, setRead] = useState(initialComanda);
  const byComanda = mode.data === 'comanda';
  const comanda = byComanda ? read : null;
  const query = useDeviceOrderQuery(comanda, mode.data === 'mesa' || comanda !== null);
  // Sem saber o modo não dá para saber o que mostrar: o erro da tela é o dele.
  const { error, isFetching, refetch } = mode.data ? query : mode;
  const data = mode.data ? query.data : undefined;
  const order = data?.order;
  const items = order?.items ?? [];

  if (byComanda && comanda === null) {
    return <ComandaScanner title="Ver a conta" onRead={setRead} onClose={() => closeOrder()} />;
  }

  return (
    <DrawerFrame
      title={comanda ? `Consumo da comanda ${comanda}` : 'Consumo da mesa'}
      closeLabel="Fechar conta"
      action={
        comanda ? (
          <Button variant="surface" title="Ler outra comanda" onPress={() => setRead(null)} />
        ) : order ? (
          <Button variant="surface" title="Atualizar" loading={isFetching} onPress={() => refetch()} />
        ) : null
      }
      footer={order ? <Totals order={order} label={comanda ? 'Total da comanda' : 'Total da mesa'} /> : null}
    >
      {!data ? (
        <LoadState
          error={error}
          message={comanda ? 'Não deu para buscar o consumo da comanda.' : 'Não deu para buscar o consumo da mesa.'}
          retrying={isFetching}
          onRetry={() => refetch()}
        />
      ) : items.length ? (
        items.map((item) => <ItemCard key={item.uuid} item={item} />)
      ) : (
        <View style={{ alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.x7 }}>
          <IconTile icon="recibo" tone="brand" size={56} iconSize={26} />
          <ThemedText variant="total">{`Nada foi pedido ${comanda ? 'nesta comanda' : 'nesta mesa'} ainda`}</ThemedText>
          <ThemedText variant="bodySecondary">O que você pedir aparece aqui.</ThemedText>
        </View>
      )}
    </DrawerFrame>
  );
}

/** "Pedir a conta" só avisa a equipe, que é quem fecha. */
function Totals({ order, label }: { order: Order; label: string }) {
  const { calling, call } = useWaiterCall();
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  // O total do PDV já inclui tudo isto; os valores só explicam a diferença para o subtotal.
  const parts = [
    { label: `Taxa de serviço (${String(order.servicePercent).replace('.', ',')}%)`, value: order.serviceValue },
    { label: 'Acréscimo', value: order.surcharge },
    { label: 'Desconto', value: -order.discountValue },
  ].filter((p) => p.value);
  return (
    <>
      {parts.length ? (
        <ThemedText variant="bodySecondary" style={{ width: '100%' }}>
          {[{ label: 'Subtotal', value: order.subtotal }, ...parts].map((p) => `${p.label}: ${brl(p.value)}`).join('  ·  ')}
        </ThemedText>
      ) : null}
      <DrawerTotal label={`${label} · ${itemsLabel(count)}`} value={order.total} />
      <Button size="lg" title="Pedir mais" onPress={() => closeOrder('/cardapio')} style={{ minWidth: 220 }} />
      {order.status === 'conta' ? (
        <ThemedText variant="bodySecondary">A conta já foi pedida. Aguarde na mesa.</ThemedText>
      ) : (
        <Button
          variant="success"
          size="lg"
          title="Pedir a conta"
          loading={calling}
          onPress={() => void call('pedir_conta')}
          style={{ minWidth: 220 }}
        />
      )}
    </>
  );
}
