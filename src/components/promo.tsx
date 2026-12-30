import { Text, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { radius, spacing, type TypeVariant, useTheme } from '@/theme';
import { brl } from '@/utils/format';

/** Selo de novidade por cima da foto. Vai dentro da View que tem a foto. */
export function NewBadge({ isNew }: { isNew?: boolean }) {
  const { colors, textStyles } = useTheme();
  if (!isNew) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: spacing.lg,
        left: spacing.lg,
        paddingVertical: spacing.xxs,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.full,
        backgroundColor: colors.success700,
      }}
    >
      <Text numberOfLines={1} style={[textStyles.badge, { fontWeight: '700', color: colors.onAction }]}>
        Novidade
      </Text>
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
