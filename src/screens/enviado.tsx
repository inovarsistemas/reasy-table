import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { cartCount, cartTotal, lineTotal } from '@/cart/logic';
import { getLastSent } from '@/cart/send';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { LineDetails } from '@/components/order/details';
import { openDrawer } from '@/components/order/drawer';
import { TopBar } from '@/components/order/top-bar';
import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme';
import { brl, clock, itemsLabel } from '@/utils/format';

const SECONDS = 15;
const BADGE = 64;

const home = () => router.dismissTo('/inicio');

/** Confirmação do pedido. Volta sozinha ao início, menos quando o cliente precisa chamar o garçom. */
export function Enviado() {
  const { colors } = useTheme();
  const [order] = useState(getLastSent);
  const [left, setLeft] = useState(SECONDS);
  const complete = !!order && !order.kept.length && !order.unclear;

  // Só conta com a tela à vista: com a conta ou o carrinho por cima, não tira o cliente de lá.
  useFocusEffect(
    useCallback(() => {
      if (!complete) return;
      setLeft(SECONDS);
      const timer = setInterval(() => setLeft((n) => n - 1), 1_000);
      return () => clearInterval(timer);
    }, [complete]),
  );
  const done = !order || left <= 0;
  useEffect(() => {
    if (done) home();
  }, [done]);

  if (!order) return null;
  const { lines, kept, comanda } = order;
  // Quem acabou de pedir já leu a comanda: a Conta abre nela, sem ler de novo.
  const seeBill = () => openDrawer(comanda ? { pathname: '/conta', params: { comanda } } : '/conta');
  const tone = complete
    ? { bg: colors.success50, line: colors.success500, strong: colors.success700 }
    : { bg: colors.warning50, line: colors.warning700, strong: colors.warning700 };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <TopBar onBill={seeBill}>
        {complete ? (
          <View style={{ width: 250, gap: spacing.sm, marginLeft: spacing.x4 }}>
            <ThemedText variant="caption">Voltando ao início em {Math.max(left, 0)} s</ThemedText>
            <View style={{ height: 6, borderRadius: radius.full, overflow: 'hidden', backgroundColor: colors.bgMuted }}>
              <View style={{ height: '100%', width: `${(Math.max(left, 0) / SECONDS) * 100}%`, backgroundColor: tone.line }} />
            </View>
          </View>
        ) : null}
      </TopBar>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.x4,
          paddingHorizontal: spacing.x6,
          paddingVertical: spacing.x5,
          backgroundColor: tone.bg,
          borderBottomWidth: 1,
          borderBottomColor: tone.line,
        }}
      >
        <View
          style={{
            width: BADGE,
            height: BADGE,
            borderRadius: radius.full,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: tone.strong,
          }}
        >
          <Icon name={complete ? 'confirmar' : 'alerta'} size={30} color={colors.onAction} />
        </View>
        <View accessibilityLiveRegion="polite" style={{ flex: 1, gap: spacing.xs }}>
          <ThemedText variant="pageTitle" accessibilityRole="header">
            {complete ? 'Pedido feito' : 'Parte do pedido não foi enviada'}
          </ThemedText>
          <ThemedText variant="body" style={{ color: tone.strong }}>
            {complete
              ? `Pedido recebido às ${clock(order.at)}${order.comanda ? ` na comanda ${order.comanda}` : ''}`
              : kept.length
                ? 'O que faltou continua no seu pedido. Chame o garçom, por favor.'
                : 'Chame o garçom para conferir o que faltou, por favor.'}
          </ThemedText>
        </View>
      </View>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 880, alignSelf: 'center', padding: spacing.x5, gap: spacing.xxl }}>
        {kept.length ? (
          <Card style={{ paddingHorizontal: spacing.x4, paddingVertical: spacing.x3, gap: spacing.md }}>
            <ThemedText variant="groupTitle" accessibilityRole="header">
              Não enviados
            </ThemedText>
            {kept.map((line) => (
              <ThemedText key={line.id} variant="body" style={{ fontWeight: '600' }}>
                {line.qty}× {line.name}
              </ThemedText>
            ))}
          </Card>
        ) : null}
        <Card style={{ paddingHorizontal: spacing.x4, paddingVertical: spacing.x3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <ThemedText variant="groupTitle" accessibilityRole="header">
              {complete ? 'Itens do pedido' : 'Enviados'}
            </ThemedText>
            <ThemedText variant="caption">{itemsLabel(cartCount(lines))}</ThemedText>
          </View>
          {lines.map((line) => (
            <View
              key={line.id}
              style={{ paddingVertical: spacing.xl, borderBottomWidth: 1, borderBottomColor: colors.borderDefault }}
            >
              <View style={{ flexDirection: 'row', gap: spacing.xl }}>
                <ThemedText variant="body" style={{ flex: 1, fontWeight: '600' }}>
                  {line.qty}× {line.name}
                </ThemedText>
                <ThemedText variant="total">{brl(lineTotal(line))}</ThemedText>
              </View>
              <LineDetails line={line} />
            </View>
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: spacing.xl }}>
            <ThemedText variant="total">Total do pedido</ThemedText>
            <ThemedText variant="priceStrong">{brl(cartTotal(lines))}</ThemedText>
          </View>
        </Card>
        <View style={{ flexDirection: 'row', gap: spacing.xl }}>
          <Button variant="secondary" size="lg" title="Ver conta" onPress={seeBill} style={{ flex: 1 }} />
          <Button size="lg" title="Pedir mais" onPress={() => router.dismissTo('/cardapio')} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </View>
  );
}
