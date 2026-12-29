import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, View } from 'react-native';

import { useSendOrder } from '@/cart/send';
import { cart, useCart } from '@/cart/store';
import { ComandaScanner } from '@/comanda/scanner';
import { Button } from '@/components/button';
import { dialog } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { IconTile } from '@/components/icon-tile';
import { closeOrder, useOrderDrawerWidth } from '@/components/order/drawer';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { useDeviceModeQuery } from '@/data/queries';
import { radius, spacing, useTheme } from '@/theme';
import { brl, itemsLabel } from '@/utils/format';

import { COLUMNS, LineRow } from './line-row';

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

/** O carrinho, no painel que abre pela direita: itens em lista e, no rodapé, o total e o envio para a cozinha. */
export function Revisar() {
  const { colors } = useTheme();
  const { lines, count, total, locked, pendingComanda } = useCart();
  const { status, tableNumber } = useConnection();
  const send = useSendOrder();
  const mode = useDeviceModeQuery();
  const [sending, setSending] = useState(false);
  const [scanning, setScanning] = useState(false);
  const wide = useOrderDrawerWidth() >= 800;

  const alertOffline = () =>
    void dialog.alert({
      title: 'Sem conexão com o restaurante',
      message: 'Seu pedido continua aqui. Tente de novo em instantes ou chame o garçom.',
      icon: 'wifi-off',
      tone: 'warning',
    });

  const submit = async () => {
    if (sending) return;
    // Envio a confirmar: repete igual, na mesma comanda. Não lê de novo.
    if (locked) return sendTo(null);
    // Sem conexão já de saída, nada foi enviado: avisa sem travar o pedido.
    if (status === 'offline') return alertOffline();
    // O modo pode ter mudado no PDV com esta tela aberta.
    setSending(true);
    const { data, isError } = await mode.refetch();
    setSending(false);
    if (isError || !data) return alertOffline();
    if (data === 'comanda') return setScanning(true);
    return sendTo(null);
  };

  const clear = async () => {
    const ok = await dialog.confirm({
      title: 'Limpar o carrinho?',
      message: 'Todos os itens saem do carrinho. O que você já pediu continua na conta.',
      confirmLabel: 'Limpar',
      icon: 'excluir',
      destructive: true,
    });
    if (ok) cart.clear();
  };

  const sendTo = async (comanda: number | null) => {
    setSending(true);
    const result = await send(comanda);
    if (result.kind === 'sent') return router.replace('/enviado');
    setSending(false);
    if (result.kind === 'rejected') {
      void dialog.alert({
        title: 'O pedido não foi aceito',
        message: {
          product: 'Um dos produtos não está mais disponível. Nada foi enviado: confira os itens e peça de novo.',
          comanda: 'Essa comanda não pode receber pedidos. Nada foi enviado: confira a comanda ou chame o garçom.',
          other: 'Nada foi enviado, e seu pedido continua aqui. Chame o garçom, por favor.',
        }[result.reason],
        icon: 'alerta',
        tone: 'danger',
      });
    }
  };

  const canClear = lines.length > 0 && !locked;
  const place = `Mesa ${tableNumber} · ${pendingComanda ? `Comanda ${pendingComanda} · ` : ''}${itemsLabel(count)}`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgSurface }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.xl,
          paddingLeft: spacing.x5,
          paddingRight: spacing.xl,
          paddingVertical: spacing.xl,
          backgroundColor: colors.action,
        }}
      >
        {/* Título no centro. Com os dois botões, quem cede é o texto da esquerda: com fonte grande no aparelho, eles
            cobririam o título. Em painel estreito, o título vai para a esquerda. */}
        {wide ? (
          <ThemedText variant="body" numberOfLines={1} style={{ flex: 1, color: colors.onAction }}>
            {place}
          </ThemedText>
        ) : null}
        <ThemedText
          variant="dialogTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={{ flex: wide ? undefined : 1, color: colors.onAction }}
        >
          Carrinho de compras
        </ThemedText>
        <View style={{ flex: wide && !canClear ? 1 : undefined, flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md }}>
          {canClear ? <Button variant="surface" title="Limpar carrinho" onPress={clear} /> : null}
          <Button variant="surface" icon="fechar" title="Continuar pedindo" onPress={closeOrder} />
        </View>
      </View>
      {lines.length ? (
        <View
          style={{
            flexDirection: 'row',
            gap: spacing.xl,
            paddingHorizontal: spacing.x5,
            paddingVertical: spacing.md,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderDefault,
          }}
        >
          <ThemedText variant="captionStrong" style={{ flex: 1 }}>
            Itens
          </ThemedText>
          <ThemedText variant="captionStrong" style={{ width: COLUMNS.qty, textAlign: 'center' }}>
            Qtd.
          </ThemedText>
          <ThemedText variant="captionStrong" style={{ width: COLUMNS.subtotal, textAlign: 'right' }}>
            Subtotal
          </ThemedText>
        </View>
      ) : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: spacing.x5 }}>
        {lines.length ? (
          lines.map((line) => <LineRow key={line.id} line={line} locked={locked} />)
        ) : (
          <View style={{ alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.x7 }}>
            <IconTile icon="carrinho" tone="brand" size={56} iconSize={26} />
            <ThemedText variant="total">Seu carrinho está vazio</ThemedText>
            <ThemedText variant="bodySecondary">Volte ao cardápio e toque em um produto para adicionar.</ThemedText>
          </View>
        )}
      </ScrollView>
      {locked && !sending ? (
        <View
          accessibilityLiveRegion="polite"
          style={{
            flexDirection: 'row',
            gap: spacing.md,
            marginHorizontal: spacing.x5,
            marginVertical: spacing.xl,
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
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: spacing.xl,
          paddingHorizontal: spacing.x5,
          paddingVertical: spacing.x3,
          borderTopWidth: 1,
          borderTopColor: colors.borderDefault,
        }}
      >
        <View style={{ flexGrow: 1 }}>
          <ThemedText variant="caption">Total do pedido</ThemedText>
          <ThemedText variant="pageTitle">{brl(total)}</ThemedText>
        </View>
        <Button size="lg" title="Adicionar mais itens" onPress={closeOrder} style={{ minWidth: 220 }} />
        <Button
          variant="success"
          size="lg"
          title={locked && !sending ? 'Tentar de novo' : 'Enviar pedido'}
          disabled={!lines.length}
          onPress={submit}
          style={{ minWidth: 220 }}
        />
      </View>
      {scanning ? (
        <ComandaScanner
          title="Em qual comanda?"
          onClose={() => setScanning(false)}
          onRead={(comanda) => {
            setScanning(false);
            void sendTo(comanda);
          }}
        />
      ) : null}
      {sending ? <SendingOverlay /> : null}
    </View>
  );
}
