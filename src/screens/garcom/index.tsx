import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import type { WaiterOption } from '@/api/types';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import type { IconName } from '@/components/icon';
import { IconTile } from '@/components/icon-tile';
import { closeOrder } from '@/components/order/drawer';
import { DrawerFrame } from '@/components/order/drawer-frame';
import { QuantityStepper } from '@/components/quantity-stepper';
import { ThemedText } from '@/components/themed-text';
import { spacing } from '@/theme';
import { REASONS, useWaiterCall } from '@/waiter/call';

function RequestCard({
  name,
  icon = 'notificacao',
  action,
  quantity,
  busy,
  onSend,
}: {
  name: string;
  icon?: IconName;
  action: string;
  /** Mostra − 1 +. max null: sem limite. */
  quantity?: { max: number | null };
  /** Há um chamado esperando resposta, deste cartão ou de outro. */
  busy: boolean;
  onSend: (quantity?: number) => Promise<void>;
}) {
  const [count, setCount] = useState(1);
  const [sending, setSending] = useState(false);
  const max = quantity?.max ?? Infinity;
  // O limite pode baixar com o painel aberto.
  const value = Math.min(count, max);
  const send = async () => {
    setSending(true);
    await onSend(quantity ? value : undefined);
    setSending(false);
  };
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.x3, padding: spacing.x3 }}>
      <IconTile icon={icon} tone="brand" size={44} iconSize={22} />
      <View style={{ flex: 1, gap: spacing.xxs }}>
        <ThemedText variant="total">{name}</ThemedText>
        {quantity?.max ? <ThemedText variant="bodySecondary">{`Até ${quantity.max}`}</ThemedText> : null}
      </View>
      {quantity ? <QuantityStepper value={value} onChange={setCount} max={max} size="md" label={name} /> : null}
      <Button
        title={action}
        accessibilityLabel={`${action}: ${name}`}
        loading={sending && busy}
        disabled={busy}
        onPress={() => void send()}
        style={{ width: 130 }}
      />
    </Card>
  );
}

/** Do que o cliente precisa: os motivos fixos e as opções do restaurante. Abre no mesmo painel do carrinho e da conta. */
export function Garcom() {
  const { calling, reasons, options, call, callOption } = useWaiterCall();
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);
  // O cliente pode ter fechado o painel antes da resposta: fechar de novo tiraria a tela de trás.
  const closeIf = (sent: boolean) => {
    if (sent && open.current) closeOrder();
  };
  const sendOption = async (o: WaiterOption, quantity?: number) => closeIf(await callOption(o, quantity));
  return (
    <DrawerFrame title="Do que você precisa?" closeLabel="Fechar">
      <ThemedText variant="bodySecondary">Avisamos a equipe, e alguém vem até a sua mesa.</ThemedText>
      {reasons.map((r) => (
        <RequestCard
          key={r}
          name={REASONS[r].label}
          icon={r === 'pedir_conta' ? 'recibo' : undefined}
          action={r === 'chamar_garcom' ? 'Chamar' : 'Pedir'}
          busy={calling}
          onSend={async () => closeIf(await call(r))}
        />
      ))}
      {options.map((o) => (
        <RequestCard
          key={`opcao-${o.id}`}
          name={o.name}
          action={o.hasQuantity ? 'Pedir' : 'Chamar'}
          quantity={o.hasQuantity ? { max: o.maxQuantity } : undefined}
          busy={calling}
          onSend={(quantity) => sendOption(o, quantity)}
        />
      ))}
    </DrawerFrame>
  );
}
