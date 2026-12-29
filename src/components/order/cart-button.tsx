import { View } from 'react-native';

import { useCart } from '@/cart/store';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme';
import { brl, itemsLabel } from '@/utils/format';

import { openDrawer } from './drawer';

export const CART_WIDTH = 140;

/** Abre o carrinho, com o número de itens no canto do botão. */
export function CartButton({ onPress = () => openDrawer('/revisar') }: { onPress?: () => void }) {
  const { colors } = useTheme();
  const { count, total, locked } = useCart();
  return (
    <View>
      <Button
        variant="secondary"
        icon="carrinho"
        iconSize={20}
        title="Carrinho"
        elevated
        accessibilityLabel={`Carrinho, ${itemsLabel(count)}, ${brl(total)}${locked ? ', envio não confirmado' : ''}`}
        onPress={onPress}
        style={{ width: CART_WIDTH, paddingHorizontal: spacing.md }}
      />
      {count ? (
        <View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: -spacing.md,
            right: -spacing.md,
            minWidth: 22,
            height: 22,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: locked ? colors.warning700 : colors.action,
          }}
        >
          {/* Envio a confirmar: o aviso vale mais que a quantidade. */}
          <ThemedText variant="badge" style={{ color: colors.onAction }}>
            {locked ? '!' : count > 99 ? '99+' : count}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}
