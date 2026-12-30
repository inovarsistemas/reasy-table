import { Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, type TypeVariant, useTheme } from '@/theme';
import { brl } from '@/utils/format';

/** Selos de promoção e novidade por cima da foto. `ribbon`: faixas na largura toda, para foto pequena. Vai dentro da View que tem a foto. */
export function ProductBadges({ product, ribbon }: { product: { originalPrice?: number | null; isNew?: boolean }; ribbon?: boolean }) {
  const { colors, textStyles } = useTheme();
  const badges = [
    ...(product.originalPrice != null ? [{ label: 'Promoção', bg: colors.promo, fg: colors.onPromo }] : []),
    ...(product.isNew ? [{ label: 'Novidade', bg: colors.success700, fg: colors.onAction }] : []),
  ];
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: ribbon ? 0 : spacing.lg,
        left: ribbon ? 0 : spacing.lg,
        right: ribbon ? 0 : undefined,
        alignItems: ribbon ? 'stretch' : 'flex-start',
        gap: ribbon ? 0 : spacing.xs,
      }}
    >
      {badges.map(({ label, bg, fg }) => (
        <View
          key={label}
          style={{
            alignItems: 'center',
            paddingVertical: spacing.xxs,
            paddingHorizontal: ribbon ? spacing.xxs : spacing.lg,
            borderRadius: ribbon ? 0 : radius.full,
            backgroundColor: bg,
          }}
        >
          <Text numberOfLines={1} adjustsFontSizeToFit={ribbon} style={[textStyles.badge, { fontWeight: '700', color: fg }]}>
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Preço do produto. Em promoção (`old`), o antigo riscado e o novo em destaque. */
export function Price({
  value,
  old,
  variant,
  oldVariant = 'price',
}: {
  value: number;
  old?: number | null;
  variant: TypeVariant;
  oldVariant?: TypeVariant;
}) {
  const { colors } = useTheme();
  if (old == null) return <ThemedText variant={variant}>{brl(value)}</ThemedText>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: spacing.md }}>
      <ThemedText variant={oldVariant} accessibilityLabel={`De ${brl(old)}`} style={{ textDecorationLine: 'line-through' }}>
        {brl(old)}
      </ThemedText>
      <ThemedText variant={variant} accessibilityLabel={`por ${brl(value)}`} style={{ color: colors.brand700 }}>
        {brl(value)}
      </ThemedText>
    </View>
  );
}

/** Preço para o leitor de tela, no rótulo do card. */
export const priceLabel = (p: { price: number; originalPrice?: number | null }) =>
  p.originalPrice == null ? brl(p.price) : `em promoção, de ${brl(p.originalPrice)} por ${brl(p.price)}`;
