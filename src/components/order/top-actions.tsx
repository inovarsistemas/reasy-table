import { View } from 'react-native';

import { Button } from '@/components/button';
import { controlHeight, spacing } from '@/theme';

import { CartButton } from './cart-button';
import { openDrawer } from './drawer';

const BILL_WIDTH = 116;

/** O que os botões ocupam do canto: quem fica na mesma linha reserva este espaço. */
export const TOP_ACTIONS_SPACE = spacing.xxl + controlHeight.md + spacing.xl + BILL_WIDTH + spacing.xl;

/** Conta e carrinho, flutuando no canto do Início e do Cardápio. Os dois abrem um painel por cima da tela. */
export function TopActions() {
  return (
    <View style={{ position: 'absolute', top: spacing.xxl, right: spacing.xxl, flexDirection: 'row', gap: spacing.xl }}>
      <Button
        variant="secondary"
        icon="recibo"
        iconSize={20}
        title="Conta"
        elevated
        onPress={() => openDrawer('/conta')}
        style={{ width: BILL_WIDTH, paddingHorizontal: spacing.md }}
      />
      <CartButton />
    </View>
  );
}
