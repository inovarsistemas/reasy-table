import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, useWindowDimensions, View } from 'react-native';

import { useSendOrder } from '@/cart/send';
import { useCart } from '@/cart/store';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { dialog } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { radius, spacing, useTheme } from '@/theme';
import { brl, itemsLabel } from '@/utils/format';

import { LineCard } from './line-card';

/** Cobre a tela inteira durante o envio: ninguém muda o pedido nem sai no meio. */
function SendingOverlay() {
  const { colors } = useTheme();
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.overlay }}>
        <View
          accessibilityLiveRegion="polite"
          style={{
            alignItems: 'center',
            gap: spacing.x3,
            padding: spacing.x6,
            borderRadius: radius.md,
            backgroundColor: colors.bgSurface,
          }}
        >
          <ActivityIndicator size="large" color={colors.action} />
          <ThemedText variant="dialogTitle">Enviando seu pedido…</ThemedText>
        </View>
      </View>
    </Modal>
  );
}

/** Revisão antes de pedir: itens, total e o envio para a cozinha. */
export function Revisar() {
  const { colors } = useTheme();
  const { lines, count, total, locked } = useCart();
  const { status, tableNumber } = useConnection();
  const send = useSendOrder();
  const [sending, setSending] = useState(false);
  const wide = useWindowDimensions().width >= 1000;

  const submit = async () => {
    if (sending) return;
    // Sem conexão já de saída, nada foi enviado: avisa sem travar o pedido.
    if (status === 'offline' && !locked) {
      void dialog.alert({
        title: 'Sem conexão com o restaurante',
        message: 'Seu pedido continua aqui. Tente de novo em instantes ou chame o garçom.',
        icon: 'wifi-off',
        tone: 'warning',
      });
      return;
    }
    setSending(true);
    const result = await send();
    if (result.kind === 'sent') return router.replace('/enviado');
    setSending(false);
    if (result.kind === 'rejected') {
      void dialog.alert({
        title: 'O pedido não foi aceito',
        message: result.missingProduct
          ? 'Um dos produtos não está mais disponível. Nada foi enviado: confira os itens e peça de novo.'
          : 'Nada foi enviado, e seu pedido continua aqui. Chame o garçom, por favor.',
        icon: 'alerta',
        tone: 'danger',
      });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgPage }}>
      <View
        style={{
          height: 64,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: spacing.xl,
          backgroundColor: colors.bgSurface,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderDefault,
        }}
      >
        <Button variant="ghost" icon="chevron-left" title="Continuar pedindo" onPress={() => router.dismissTo('/cardapio')} />
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'baseline',
          gap: spacing.xl,
          paddingHorizontal: spacing.x5,
          paddingTop: spacing.x4,
          paddingBottom: spacing.xxl,
        }}
      >
        <ThemedText variant="pageTitle" accessibilityRole="header">
          Revisar pedido
        </ThemedText>
        <ThemedText variant="body" style={{ color: colors.ink700 }}>
          Mesa {tableNumber} · {itemsLabel(count)}
        </ThemedText>
      </View>
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column', gap: wide ? spacing.x5 : 0 }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            gap: spacing.xl,
            paddingLeft: spacing.x5,
            paddingRight: wide ? 0 : spacing.x5,
            paddingBottom: spacing.x5,
          }}
        >
          {lines.length ? (
            lines.map((line) => <LineCard key={line.id} line={line} locked={locked} />)
          ) : (
            <ThemedText variant="body">Seu pedido está vazio. Volte ao cardápio para escolher.</ThemedText>
          )}
        </ScrollView>
        <View style={wide ? { width: 360, marginRight: spacing.x5 } : { padding: spacing.xl }}>
          <Card style={{ padding: spacing.x4, gap: spacing.xxl }}>
            {locked && !sending ? (
              <View
                accessibilityLiveRegion="polite"
                style={{
                  flexDirection: 'row',
                  gap: spacing.md,
                  padding: spacing.xl,
                  borderRadius: radius.md,
                  backgroundColor: colors.warning50,
                }}
              >
                <Icon name="alerta" size={18} color={colors.warning700} />
                <ThemedText variant="bodySecondary" style={{ flex: 1, color: colors.warning700 }}>
                  Não deu para confirmar o envio. Toque em Tentar de novo: se o pedido já chegou, ele não vai em dobro. Se
                  continuar assim, chame o garçom.
                </ThemedText>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <ThemedText variant="total">Total do pedido</ThemedText>
              <ThemedText variant="pageTitle">{brl(total)}</ThemedText>
            </View>
            <Button size="lg" title={locked && !sending ? 'Tentar de novo' : 'Pedir'} disabled={!lines.length} onPress={submit} />
          </Card>
        </View>
      </View>
      {sending ? <SendingOverlay /> : null}
    </View>
  );
}
