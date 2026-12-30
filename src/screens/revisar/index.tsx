import { useState } from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';

import { useSendOrder } from '@/cart/send';
import { cart, useCart } from '@/cart/store';
import { ComandaScanner } from '@/comanda/scanner';
import { Button } from '@/components/button';
import { dialog } from '@/components/dialog';
import { Icon } from '@/components/icon';
import { IconTile } from '@/components/icon-tile';
import { closeOrder } from '@/components/order/drawer';
import { DrawerFrame, DrawerTotal } from '@/components/order/drawer-frame';
import { ThemedText } from '@/components/themed-text';
import { toast } from '@/components/toast';
import { useConnection } from '@/connection/connection-provider';
import { useDeviceModeQuery } from '@/data/queries';
import { radius, spacing, useTheme } from '@/theme';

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

/** O carrinho, no painel que abre pela direita: itens em cartões e, no rodapé, o total e o envio para a cozinha. */
export function Revisar() {
  const { colors } = useTheme();
  const { lines, total, locked } = useCart();
  const { status } = useConnection();
  const send = useSendOrder();
  const mode = useDeviceModeQuery();
  const [sending, setSending] = useState(false);
  const [scanning, setScanning] = useState(false);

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
    if (data === 'cardapio') {
      return void dialog.alert({
        title: 'Pedidos pelo tablet desligados',
        message: 'Nada foi enviado. Para pedir, chame o garçom.',
        icon: 'alerta',
        tone: 'warning',
      });
    }
    if (data === 'comanda') return setScanning(true);
    return sendTo(null);
  };

  /** O Reasy abre a comanda que receber: um número lido errado cairia na conta de outro. */
  const confirmComanda = async (comanda: number) => {
    const ok = await dialog.confirm({
      title: `Enviar para a comanda ${comanda}?`,
      message: 'Confira se é o número da sua comanda.',
      cancelLabel: 'Voltar',
      confirmLabel: 'Enviar pedido',
      icon: 'recibo',
    });
    if (ok) await sendTo(comanda);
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
    setSending(false);
    if (result.kind === 'sent') {
      const { kept, unclear } = result;
      if (!kept.length && !unclear) {
        toast.success('Pedido enviado com sucesso');
        return closeOrder();
      }
      // Não é sucesso: o cliente precisa saber o que faltou. O que sobrou continua no carrinho, que fica aberto.
      if (!kept.length) closeOrder();
      return void dialog.alert({
        title: 'Parte do pedido não foi enviada',
        message: kept.length
          ? `Faltou: ${kept.map((l) => `${l.qty}× ${l.name}`).join(', ')}. O resto já foi enviado. Chame o garçom, por favor.`
          : 'Chame o garçom para conferir o que faltou, por favor.',
        icon: 'alerta',
        tone: 'warning',
      });
    }
    if (result.kind === 'rejected') {
      void dialog.alert({
        title: 'O pedido não foi aceito',
        message: {
          product: 'Um dos produtos não está mais disponível. Nada foi enviado: confira os itens e peça de novo.',
          comanda: 'Esta comanda está em outra mesa. Nada foi enviado: chame o garçom.',
          other: 'Nada foi enviado, e seu pedido continua aqui. Chame o garçom, por favor.',
        }[result.reason],
        icon: 'alerta',
        tone: 'danger',
      });
    }
  };

  return (
    <>
      <DrawerFrame
        title="Carrinho de compras"
        closeLabel="Fechar carrinho"
        action={lines.length && !locked ? <Button variant="surface" title="Limpar carrinho" onPress={clear} /> : null}
        notice={
          locked && !sending ? (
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
          ) : null
        }
        footer={
          <>
            <DrawerTotal label="Total do pedido" value={total} />
            <Button size="lg" title="Adicionar mais itens" onPress={() => closeOrder('/cardapio')} style={{ minWidth: 220 }} />
            <Button
              variant="success"
              size="lg"
              title={locked && !sending ? 'Tentar de novo' : 'Enviar pedido'}
              disabled={!lines.length}
              onPress={submit}
              style={{ minWidth: 220 }}
            />
          </>
        }
      >
        {lines.length ? (
          lines.map((line) => <LineCard key={line.id} line={line} locked={locked} />)
        ) : (
          <View style={{ alignItems: 'center', gap: spacing.lg, paddingVertical: spacing.x7 }}>
            <IconTile icon="carrinho" tone="brand" size={56} iconSize={26} />
            <ThemedText variant="total">Seu carrinho está vazio</ThemedText>
            <ThemedText variant="bodySecondary">Volte ao cardápio e toque em um produto para adicionar.</ThemedText>
          </View>
        )}
      </DrawerFrame>
      {scanning ? (
        <ComandaScanner
          title="Em qual comanda?"
          onClose={() => setScanning(false)}
          onRead={(comanda) => {
            setScanning(false);
            void confirmComanda(comanda);
          }}
        />
      ) : null}
      {sending ? <SendingOverlay /> : null}
    </>
  );
}
