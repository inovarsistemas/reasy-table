import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { Order } from '@/api/types';
import { ComandaScanner } from '@/comanda/scanner';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { IconTile } from '@/components/icon-tile';
import { LoadState } from '@/components/load-state';
import { LineDetails } from '@/components/order/details';
import { ThemedText } from '@/components/themed-text';
import { useDeviceModeQuery, useDeviceOrderQuery } from '@/data/queries';
import { spacing, useTheme } from '@/theme';
import { brl, clock, itemsLabel } from '@/utils/format';
import { useWaiterCall } from '@/waiter/call';

const more = () => router.dismissTo('/cardapio');

/**
 * O consumo da mesa ou, quando o PDV usa comandas, só o da comanda que o cliente ler. Inclui o que o garçom ou o caixa
 * lançou. "Pedir a conta" só avisa a equipe, que é quem fecha. Sair da tela esquece a comanda.
 */
export function Conta({ initialComanda }: { initialComanda: number | null }) {
  const { colors } = useTheme();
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
    return (
      <ComandaScanner
        title="Ver a conta"
        onRead={setRead}
        onClose={() => (router.canGoBack() ? router.back() : more())}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.x5, gap: spacing.x3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.x3 }}>
          <View style={{ flex: 1, gap: spacing.xs }}>
            {comanda ? <ThemedText variant="caption">Comanda {comanda}</ThemedText> : null}
            <ThemedText variant="pageTitle" accessibilityRole="header">
              {comanda ? 'Consumo da comanda' : 'Consumo da mesa'}
            </ThemedText>
          </View>
          {comanda ? <Button variant="ghost" title="Ler outra comanda" onPress={() => setRead(null)} /> : null}
          {order ? <Button variant="ghost" title="Atualizar" loading={isFetching} onPress={() => refetch()} /> : null}
          <Button variant="secondary" icon="talheres" title="Pedir mais" onPress={more} />
        </View>
        {!data ? (
          <LoadState
            error={error}
            message={comanda ? 'Não deu para buscar o consumo da comanda.' : 'Não deu para buscar o consumo da mesa.'}
            retrying={isFetching}
            onRetry={() => refetch()}
          />
        ) : !items.length ? (
          <View style={{ alignItems: 'center', gap: spacing.lg, padding: spacing.x6 }}>
            <IconTile icon="recibo" tone="brand" size={56} iconSize={26} />
            <ThemedText variant="total">{`Nada foi pedido ${comanda ? 'nesta comanda' : 'nesta mesa'} ainda`}</ThemedText>
            <ThemedText variant="caption">O que você pedir aparece aqui.</ThemedText>
          </View>
        ) : (
          <Card style={{ paddingHorizontal: spacing.x4 }}>
            {items.map((item, i) => (
              <View
                key={item.uuid}
                style={{
                  flexDirection: 'row',
                  gap: spacing.x3,
                  paddingVertical: spacing.xxl,
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: colors.borderDefault,
                }}
              >
                <ThemedText variant="body" style={{ width: 44, fontWeight: '700' }}>
                  {item.quantity}×
                </ThemedText>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="body" style={{ fontWeight: '600' }}>
                    {item.productName}
                  </ThemedText>
                  <LineDetails line={{ answers: item.answers ?? [], note: item.note }} />
                </View>
                {item.launchedAt ? (
                  <ThemedText variant="body" style={{ color: colors.ink700 }}>
                    {clock(Date.parse(item.launchedAt))}
                  </ThemedText>
                ) : null}
                <ThemedText variant="body" style={{ minWidth: 96, textAlign: 'right', fontWeight: '600' }}>
                  {brl(item.total)}
                </ThemedText>
              </View>
            ))}
          </Card>
        )}
      </ScrollView>
      {order ? <Totals order={order} label={comanda ? 'Total da comanda' : 'Total da mesa'} /> : null}
    </View>
  );
}

/** Barra na borda de baixo: o total, de onde ele vem e o pedido da conta no canto direito. */
function Totals({ order, label }: { order: Order; label: string }) {
  const { colors } = useTheme();
  const { calling, call } = useWaiterCall();
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  // O total do PDV já inclui tudo isto; os valores só explicam a diferença para o subtotal.
  const parts = [
    { label: `Taxa de serviço (${String(order.servicePercent).replace('.', ',')}%)`, value: order.serviceValue },
    { label: 'Acréscimo', value: order.surcharge },
    { label: 'Desconto', value: -order.discountValue },
  ].filter((p) => p.value);
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: spacing.x6,
        rowGap: spacing.xl,
        paddingHorizontal: spacing.x5,
        paddingVertical: spacing.x3,
        backgroundColor: colors.bgDark,
      }}
    >
      <View>
        <ThemedText variant="caption" style={{ color: colors.onDarkSecondary }}>
          {label} · {itemsLabel(count)}
        </ThemedText>
        <ThemedText variant="pageTitle" style={{ color: colors.onDark }}>
          {brl(order.total)}
        </ThemedText>
      </View>
      <View style={{ flexGrow: 1, flexShrink: 1, flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.x5, rowGap: spacing.sm }}>
        {parts.length
          ? [{ label: 'Subtotal', value: order.subtotal }, ...parts].map((p) => (
              <View key={p.label}>
                <ThemedText variant="caption" style={{ color: colors.onDarkSecondary }}>
                  {p.label}
                </ThemedText>
                <ThemedText variant="total" style={{ color: colors.onDark }}>
                  {brl(p.value)}
                </ThemedText>
              </View>
            ))
          : null}
      </View>
      {order.status === 'conta' ? (
        <ThemedText variant="bodySecondary" style={{ color: colors.onDarkSecondary }}>
          A conta já foi pedida. Aguarde na mesa.
        </ThemedText>
      ) : (
        <Button
          size="lg"
          title="Pedir a conta"
          loading={calling}
          onPress={() => void call('pedir_conta')}
          style={{ minWidth: 292 }}
        />
      )}
    </View>
  );
}
