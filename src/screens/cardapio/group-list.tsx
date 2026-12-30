import { Pressable, ScrollView, View } from 'react-native';

import type { CatalogCategories } from '@/api/types';
import { ThemedText } from '@/components/themed-text';
import type { MenuItem } from '@/data/menu';
import { PROMO, TOP } from '@/data/queries';
import { controlHeight, radius, spacing, useTheme } from '@/theme';

/** Coluna de grupos: os da categoria, ou todos se o restaurante não usa categorias. "Todos" e os destaques ficam na padrão. '' = todos; null = nenhum marcado (durante uma busca). "Mais pedidos" e "Promoções" só aparecem quando o PDV tem o que mostrar. */
export function GroupList({
  categories,
  category,
  selected,
  onPick,
}: {
  categories: CatalogCategories;
  category?: MenuItem;
  selected: string | null;
  onPick: (group: string) => void;
}) {
  const { colors } = useTheme();
  const highlights = [
    ...(categories.topCount > 0 ? [{ value: TOP, label: 'Mais pedidos', count: categories.topCount }] : []),
    ...(categories.promoCount ? [{ value: PROMO, label: 'Promoções', count: categories.promoCount }] : []),
    { value: '', label: 'Todos', count: categories.total },
  ];
  const items = [
    ...(!category || category.isDefault ? highlights : []),
    ...(category?.groups ?? categories.groups).map((g) => ({ value: g.name, label: g.name, count: g.count })),
  ];
  return (
    <ScrollView contentContainerStyle={{ paddingVertical: spacing.lg }}>
      <ThemedText variant="overline" style={{ paddingHorizontal: spacing.x3, paddingVertical: spacing.md }}>
        Grupos
      </ThemedText>
      {items.map((item) => {
        const on = item.value === selected;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onPick(item.value)}
            style={({ pressed }) => ({
              minHeight: controlHeight.lg,
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
              paddingHorizontal: spacing.x3,
              paddingVertical: spacing.md,
              backgroundColor: on || pressed ? colors.bgMuted : 'transparent',
            })}
          >
            {on ? (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  top: spacing.lg,
                  bottom: spacing.lg,
                  width: 3,
                  borderRadius: radius.full,
                  backgroundColor: colors.brand500,
                }}
              />
            ) : null}
            <ThemedText
              variant="body"
              numberOfLines={2}
              style={{ flex: 1, fontWeight: on ? '700' : '500', color: on ? colors.ink900 : colors.ink700 }}
            >
              {item.label}
            </ThemedText>
            <ThemedText variant="meta">{item.count}</ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
