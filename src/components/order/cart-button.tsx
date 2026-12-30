import { View } from 'react-native';

import { useCart } from '@/cart/store';
import { ThemedText } from '@/components/themed-text';
import { radius, spacing, useTheme } from '@/theme';
import { brl, itemsLabel } from '@/utils/format';

import { openDrawer } from './drawer';
import { HeaderAction } from './header-action';

/** Abre o carrinho, com o número de itens no canto do ícone. */
export function CartButton({ onPress = () => openDrawer('/revisar') }: { onPress?: () => void }) {
  const { colors } = useTheme();
  const { count, total, locked } = useCart();
  return (
    <HeaderAction
      icon="shopping-cart"
      lines={['Carrinho', 'de compras']}
      accessibilityLabel={`Carrinho de compras, ${itemsLabel(count)}, ${brl(total)}${locked ? ', envio não confirmado' : ''}`}
      onPress={onPress}
      badge={
        count ? (
          <View
            pointerEvents="none"
            importantForAccessibility="no-hide-descendants"
            style={{
              position: 'absolute',
              top: -spacing.md,
              right: -spacing.md,
              minWidth: 22,
              height: 22,
              paddingHorizontal: spacing.xs,
              borderRadius: radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: locked ? colors.warning700 : colors.onAction,
            }}
          >
            {/* Envio a confirmar: o aviso vale mais que a quantidade. */}
            <ThemedText variant="badge" style={{ color: locked ? colors.onAction : colors.action }}>
              {locked ? '!' : count > 99 ? '99+' : count}
            </ThemedText>
          </View>
        ) : null
      }
    />
  );
}
