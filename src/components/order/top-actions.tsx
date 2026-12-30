import { View } from 'react-native';

import { Button } from '@/components/button';
import { useMenuOnly } from '@/data/queries';
import { spacing } from '@/theme';

import { CartButton } from './cart-button';
import { openDrawer } from './drawer';

const WAITER_WIDTH = 146;
const BILL_WIDTH = 130;

/**
 * Garçom, conta e carrinho, no canto de todas as telas do cardápio. Abrem um painel por cima da tela.
 * Somem quando a loja não aceita pedido pelo tablet. `onCart` troca o que o toque no carrinho faz.
 */
export function TopActions({ onCart }: { onCart?: () => void }) {
  if (useMenuOnly()) return null;
  return (
    <View style={{ flexDirection: 'row', gap: spacing.xl }}>
      <Button
        variant="secondary"
        icon="notificacao"
        iconSize={20}
        title="Garçom"
        accessibilityLabel="Chamar o garçom"
        elevated
        onPress={() => openDrawer('/garcom')}
        style={{ width: WAITER_WIDTH, paddingHorizontal: spacing.md }}
      />
      <Button
        variant="secondary"
        icon="recibo"
        iconSize={20}
        title="Conta"
        elevated
        onPress={() => openDrawer('/conta')}
        style={{ width: BILL_WIDTH, paddingHorizontal: spacing.md }}
      />
      <CartButton onPress={onCart} />
    </View>
  );
}
