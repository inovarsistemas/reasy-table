import { View } from 'react-native';

import { Button } from '@/components/button';
import { useMenuOnly } from '@/data/queries';
import { spacing } from '@/theme';
import { useWaiterCall } from '@/waiter/call';

import { CartButton } from './cart-button';
import { openDrawer } from './drawer';

const WAITER_WIDTH = 146;
const BILL_WIDTH = 130;

/**
 * Garçom, conta e carrinho, no canto de todas as telas do cardápio. Os dois últimos abrem um painel por cima da tela;
 * Somem quando a loja não aceita pedido pelo tablet. `onBill` e `onCart` trocam o que o toque faz.
 */
export function TopActions({ onBill, onCart }: { onBill?: () => void; onCart?: () => void }) {
  const { calling, choose } = useWaiterCall();
  if (useMenuOnly()) return null;
  return (
    <View style={{ flexDirection: 'row', gap: spacing.xl }}>
      {/* Desligado enquanto o PDV não responde: cada chamado imprime. */}
      <Button
        variant="secondary"
        icon="notificacao"
        iconSize={20}
        title="Garçom"
        accessibilityLabel="Chamar o garçom"
        elevated
        loading={calling}
        onPress={() => void choose()}
        style={{ width: WAITER_WIDTH, paddingHorizontal: spacing.md }}
      />
      <Button
        variant="secondary"
        icon="recibo"
        iconSize={20}
        title="Conta"
        elevated
        onPress={onBill ?? (() => openDrawer('/conta'))}
        style={{ width: BILL_WIDTH, paddingHorizontal: spacing.md }}
      />
      <CartButton onPress={onCart} />
    </View>
  );
}
