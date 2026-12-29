import { router } from 'expo-router';
import { View } from 'react-native';

import { useCart } from '@/cart/store';
import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { controlHeight, radius, spacing, useTheme } from '@/theme';
import { brl, itemsLabel } from '@/utils/format';

/** O que o botão ocupa do canto: quem fica na mesma linha reserva este espaço. */
export const CART_BUTTON_SPACE = spacing.xxl + controlHeight.md + spacing.xl;

/** Flutua no canto do Início e do Cardápio e abre "Meu pedido", com o número de itens no ícone. */
export function CartButton() {
  const { colors } = useTheme();
  const { count, total, locked } = useCart();
  return (
    <View style={{ position: 'absolute', top: spacing.xxl, right: spacing.xxl }}>
      <Button
        variant="secondary"
        icon="carrinho"
        iconSize={22}
        elevated
        accessibilityLabel={`Meu pedido, ${itemsLabel(count)}, ${brl(total)}${locked ? ', envio não confirmado' : ''}`}
        onPress={() => router.navigate('/revisar')}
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
