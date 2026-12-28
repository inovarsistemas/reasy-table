import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { cart, useCart } from '@/cart/store';
import { Button } from '@/components/button';
import { dialog } from '@/components/dialog';
import { NewPin } from '@/components/new-pin';
import { SetupLayout } from '@/components/setup-layout';
import { TablePicker } from '@/components/table-picker';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { useSession } from '@/session/session-provider';
import { useTable } from '@/table/table-provider';
import { radius, spacing, useTheme } from '@/theme';
import { itemsLabel } from '@/utils/format';

import { Unlock } from './unlock';

/** Esquecido aberto, fecha sozinho: o tablet fica na mão do cliente. */
const AUTO_CLOSE_MS = 2 * 60_000;

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Ajustes do tablet, atrás do PIN. Sair da tela (ou do app) tranca de novo. */
export function Ajustes() {
  const [unlocked, setUnlocked] = useState(false);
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
      {unlocked ? <Settings /> : <Unlock onUnlock={() => setUnlocked(true)} onClose={close} />}
    </View>
  );
}

function Settings() {
  const { pairing, storeName, status, forgetPdv } = useConnection();
  const { status: session, collaborator, signOut } = useSession();
  const { number, changeNumber, changePin } = useTable();
  const order = useCart();
  const [view, setView] = useState<'menu' | 'mesa' | 'pin'>('menu');
  const back = () => setView('menu');
  // A lista de mesas precisa do PDV respondendo e de alguém logado.
  const canPick = status === 'online' && session === 'signed-in';

  if (view === 'mesa') {
    return (
      <SetupLayout
        key="mesa"
        title="Trocar de mesa"
        description={`Hoje este tablet é da mesa ${number}. O que já foi pedido continua na mesa ${number}; o pedido em montagem é apagado.`}
        footer={<Button variant="secondary" title="Voltar" onPress={back} />}
      >
        <TablePicker
          current={number}
          onPick={(n) =>
            changeNumber(n).then(
              () => {
                if (n !== number) cart.clear();
                back();
              },
              () =>
              dialog.alert({ title: 'Não foi possível salvar a mesa', message: 'Tente de novo.', icon: 'alerta', tone: 'danger' }),
            )
          }
        />
      </SetupLayout>
    );
  }
  if (view === 'pin') {
    return (
      <SetupLayout key="pin" title="Trocar o PIN" footer={<Button variant="secondary" title="Voltar" onPress={back} />}>
        <NewPin onDone={(pin) => changePin(pin).then(back)} />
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
  const leave = async () => {
    const ok = await dialog.confirm({
      title: 'Sair deste colaborador?',
      message: 'O cardápio só volta depois que alguém entrar de novo. A mesa e o PIN continuam salvos.',
      confirmLabel: 'Sair',
      icon: 'sair',
      destructive: true,
    });
    if (ok) signOut();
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

  return (
    <SetupLayout
      key="menu"
      title="Ajustes do tablet"
      description={`Versão ${Constants.expoConfig?.version ?? '-'}`}
      footer={<Button title="Fechar" onPress={close} />}
    >
      <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.xl }}>
        <Row label="Mesa" value={String(number)} action="Trocar" disabled={!canPick} onPress={() => setView('mesa')} />
        {order.count ? (
          <Row
            label="Pedido em montagem"
            value={`${itemsLabel(order.count)}${order.locked ? ', envio não confirmado' : ''}`}
            action="Apagar"
            onPress={clearOrder}
          />
        ) : null}
        <Row label="PIN dos ajustes" value="••••" action="Trocar" onPress={() => setView('pin')} />
        <Row
          label="Colaborador"
          value={collaborator?.name ?? 'Ninguém entrou'}
          action="Sair"
          disabled={!collaborator}
          onPress={leave}
        />
        <Row
          label="PDV"
          value={`${storeName ?? 'Sem resposta'}${pairing ? ` (${pairing.host})` : ''}`}
          action="Desconectar"
          onPress={unpair}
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
  action: string;
  disabled?: boolean;
  onPress: () => void;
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
      <Button
        variant="secondary"
        title={action}
        accessibilityLabel={`${action}: ${label}`}
        disabled={disabled}
        onPress={onPress}
      />
    </View>
  );
}
