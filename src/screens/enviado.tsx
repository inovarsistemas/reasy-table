import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { cartCount, cartTotal, lineTotal } from '@/cart/logic';
import { getLastSent } from '@/cart/send';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon } from '@/components/icon';
import { LineDetails } from '@/components/order/details';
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
  const auto = !order || order.printed;

  useEffect(() => {
    if (!auto) return;
    const timer = setInterval(() => setLeft((n) => n - 1), 1_000);
    return () => clearInterval(timer);
  }, [auto]);
  const done = !order || left <= 0;
  useEffect(() => {
    if (done) home();
  }, [done]);

  if (!order) return null;
  const { lines, printed } = order;
  const tone = printed
    ? { bg: colors.success50, line: colors.success500, strong: colors.success700 }
    : { bg: colors.warning50, line: colors.warning700, strong: colors.warning700 };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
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
          <Icon name={printed ? 'confirmar' : 'alerta'} size={30} color={colors.onAction} />
        </View>
        <View accessibilityLiveRegion="polite" style={{ flex: 1, gap: spacing.xs }}>
          <ThemedText variant="pageTitle" accessibilityRole="header">
            {printed ? 'Pedido feito' : 'Chame o garçom, por favor'}
          </ThemedText>
          <ThemedText variant="body" style={{ color: tone.strong }}>
            {printed
              ? `Enviado para a cozinha às ${clock(order.at)}`
              : 'Seu pedido foi registrado, mas a cozinha pode não ter recebido. Não precisa pedir de novo.'}
          </ThemedText>
        </View>
        {auto ? (
          <View style={{ width: 220, gap: spacing.sm }}>
            <ThemedText variant="caption">Voltando ao início em {Math.max(left, 0)} s</ThemedText>
            <View style={{ height: 6, borderRadius: radius.full, overflow: 'hidden', backgroundColor: colors.bgSurface }}>
              <View style={{ height: '100%', width: `${(Math.max(left, 0) / SECONDS) * 100}%`, backgroundColor: tone.line }} />
            </View>
          </View>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 880, alignSelf: 'center', padding: spacing.x5, gap: spacing.xxl }}>
        <Card style={{ paddingHorizontal: spacing.x4, paddingVertical: spacing.x3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <ThemedText variant="groupTitle" accessibilityRole="header">
              Itens do pedido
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
          <Button variant="secondary" size="lg" title="Voltar ao início" onPress={home} style={{ flex: 1 }} />
          <Button size="lg" title="Pedir mais" onPress={() => router.dismissTo('/cardapio')} style={{ flex: 1 }} />
        </View>
      </ScrollView>
    </View>
  );
}
