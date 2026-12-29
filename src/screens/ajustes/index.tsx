import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { queryClient } from '@/api/query-client';
import { cart, useCart } from '@/cart/store';
import { Button } from '@/components/button';
import { dialog } from '@/components/dialog';
import { SetupLayout } from '@/components/setup-layout';
import { TableForm } from '@/components/table-form';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { queryKeys, useDeviceModeLabel } from '@/data/queries';
import { radius, spacing, useTheme } from '@/theme';
import { itemsLabel } from '@/utils/format';

import { disownKiosk, isKioskOwner, releaseKiosk } from '../../../modules/kiosk';

import { CollaboratorUnlock } from './collaborator-unlock';
import { Unlock } from './unlock';

/** Esquecido aberto, fecha sozinho: o tablet fica na mão do cliente. */
const AUTO_CLOSE_MS = 2 * 60_000;

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Ajustes do tablet, atrás da senha de um colaborador. Sair da tela (ou do app) tranca de novo. */
export function Ajustes() {
  const [unlocked, setUnlocked] = useState(false);
  const [support, setSupport] = useState(false);
  const { pairing } = useConnection();
  const unlock = () => setUnlocked(true);
  const [touches, setTouches] = useState(0);

  useEffect(() => {
    const timer = setTimeout(close, AUTO_CLOSE_MS);
    return () => clearTimeout(timer);
  }, [touches]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') setUnlocked(false);
    });
    return () => sub.remove();
  }, []);

  return (
    <View style={{ flex: 1 }} onTouchStart={() => setTouches((n) => n + 1)}>
      {unlocked ? (
        <Settings />
      ) : pairing && !support ? (
        <CollaboratorUnlock pairing={pairing} onUnlock={unlock} onClose={close} onUseSupport={() => setSupport(true)} />
      ) : (
        <Unlock onUnlock={unlock} onClose={close} />
      )}
    </View>
  );
}

function Settings() {
  const { pairing, storeName, status, tableNumber, changeTable, forgetPdv } = useConnection();
  const order = useCart();
  const mode = useDeviceModeLabel();
  const [view, setView] = useState<'menu' | 'mesa'>('menu');
  const [owner] = useState(isKioskOwner);
  const back = () => setView('menu');

  if (view === 'mesa') {
    return (
      <SetupLayout
        key="mesa"
        title="Trocar de mesa"
        description={`Hoje este tablet é da mesa ${tableNumber}. O que já foi pedido continua nela; o pedido em montagem é apagado.`}
        footer={<Button variant="secondary" title="Voltar" onPress={back} />}
      >
        <TableForm
          initial={tableNumber ?? undefined}
          submitLabel="Trocar"
          onSubmit={async (n) => {
            if (n !== tableNumber) {
              await changeTable(n);
              cart.clear();
              queryClient.removeQueries({ queryKey: queryKeys.deviceOrders });
            }
            back();
          }}
        />
      </SetupLayout>
    );
  }

  const clearOrder = async () => {
    const ok = await dialog.confirm({
      title: 'Apagar o pedido em montagem?',
      message: order.locked
        ? 'O envio dele não foi confirmado. Veja no PDV se já chegou antes de apagar.'
        : 'Os itens escolhidos neste tablet somem. O que já foi enviado continua na mesa.',
      confirmLabel: 'Apagar',
      icon: 'excluir',
      destructive: true,
    });
    if (ok) cart.clear();
  };
  const unpair = async () => {
    const ok = await dialog.confirm({
      title: 'Desconectar deste PDV?',
      message: 'O pareamento será apagado e você vai precisar de um QR novo para usar o tablet.',
      confirmLabel: 'Desconectar',
      icon: 'qrcode',
      destructive: true,
    });
    if (ok) await forgetPdv();
  };

  const removeLock = async () => {
    const ok = await dialog.confirm({
      title: 'Remover o bloqueio deste tablet?',
      message: 'O cliente vai poder sair do app. Para bloquear de novo, só com o tablet ligado a um computador.',
      confirmLabel: 'Remover',
      icon: 'excluir',
      destructive: true,
    });
    if (ok) await disownKiosk();
  };

  return (
    <SetupLayout
      key="menu"
      title="Ajustes do tablet"
      description={`Versão ${Constants.expoConfig?.version ?? '-'}`}
      footer={
        <>
          {/* Só solta agora: ao voltar para o app, o tablet trava de novo. */}
          <Button variant="secondary" title="Sair do app" onPress={() => void releaseKiosk()} />
          <Button title="Fechar" onPress={close} />
        </>
      }
    >
      <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.xl }}>
        <Row label="Mesa" value={String(tableNumber)} action="Trocar" disabled={status !== 'online'} onPress={() => setView('mesa')} />
        <Row label="Pedidos por" value={mode ?? (status === 'online' ? 'Consultando…' : 'Sem resposta')} />
        {order.count ? (
          <Row
            label="Pedido em montagem"
            value={`${itemsLabel(order.count)}${order.locked ? ', envio não confirmado' : ''}`}
            action="Apagar"
            onPress={clearOrder}
          />
        ) : null}
        <Row
          label="PDV"
          value={`${storeName ?? 'Sem resposta'}${pairing ? ` (${pairing.host})` : ''}`}
          action="Desconectar"
          onPress={unpair}
        />
        <Row
          label="Bloqueio do tablet"
          value={owner ? 'Ativo' : 'Não ativado: o cliente consegue sair do app'}
          action={owner ? 'Remover' : undefined}
          onPress={removeLock}
        />
      </View>
    </SetupLayout>
  );
}

function Row({
  label,
  value,
  action,
  disabled,
  onPress,
}: {
  label: string;
  value: string;
  action?: string;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.x3,
        padding: spacing.x3,
        borderRadius: radius.md,
        borderCurve: 'continuous',
        borderWidth: 1,
        borderColor: colors.borderDefault,
        backgroundColor: colors.bgSurface,
      }}
    >
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <ThemedText variant="caption">{label}</ThemedText>
        <ThemedText variant="body" style={{ fontWeight: '600' }}>
          {value}
        </ThemedText>
      </View>
      {action ? (
        <Button
          variant="secondary"
          title={action}
          accessibilityLabel={`${action}: ${label}`}
          disabled={disabled}
          onPress={onPress}
        />
      ) : null}
    </View>
  );
}
