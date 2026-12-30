import { ScrollView } from 'react-native';

import type { CatalogCategories } from '@/api/types';
import { NavItem } from '@/components/nav-item';
import type { MenuItem } from '@/data/menu';
import { PROMO, TOP } from '@/data/queries';
import { spacing } from '@/theme';

type GroupItem = { value: string; label: string };

/**
 * O que a coluna lista, na ordem: os grupos da categoria, ou todos se o restaurante não usa categorias. "Mais pedidos" e
 * "Promoções" ficam na padrão, e só quando o PDV tem o que mostrar.
 */
export function groupItems(categories: CatalogCategories, category?: MenuItem): GroupItem[] {
  const highlights = [
    ...(categories.topCount > 0 ? [{ value: TOP, label: 'Mais pedidos' }] : []),
    ...(categories.promoCount ? [{ value: PROMO, label: 'Promoções' }] : []),
  ];
  return [
    ...(!category || category.isDefault ? highlights : []),
    ...(category?.groups ?? categories.groups).map((g) => ({ value: g.name, label: g.name })),
  ];
}

/** Coluna de grupos, com os mesmos itens do menu lateral. selected null = nenhum marcado (durante uma busca). */
export function GroupList({
  items,
  selected,
  onPick,
}: {
  items: GroupItem[];
  selected: string | null;
  onPick: (group: string) => void;
}) {
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.lg }}>
      {items.map(({ value, label }) => (
        <NavItem key={value} label={label} on={value === selected} open={() => onPick(value)} wordMax={13} />
      ))}
    </ScrollView>
  );
}
