import { useEffect, useRef } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';

import type { CatalogCategories } from '@/api/types';
import { NavItem } from '@/components/nav-item';
import type { MenuItem } from '@/data/menu';
import { PROMO, TOP } from '@/data/queries';
import { spacing } from '@/theme';

/** `count`: quantos produtos o PDV diz que o grupo tem. */
export type GroupItem = { value: string; label: string; count: number };

/**
 * O que a coluna lista, na ordem: os grupos da categoria, ou todos se o restaurante não usa categorias. "Mais pedidos" e
 * "Promoções" ficam na padrão, e só quando o PDV tem o que mostrar.
 */
export function groupItems(categories: CatalogCategories, category?: MenuItem): GroupItem[] {
  const highlights = [
    ...(categories.topCount > 0 ? [{ value: TOP, label: 'Mais pedidos', count: categories.topCount }] : []),
    ...(categories.promoCount ? [{ value: PROMO, label: 'Promoções', count: categories.promoCount }] : []),
  ];
  return [
    ...(!category || category.isDefault ? highlights : []),
    ...(category?.groups ?? categories.groups).map((g) => ({ value: g.name, label: g.name, count: g.count })),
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
  // A rolagem dos produtos troca o grupo sozinha: o marcado não pode ficar fora da coluna.
  const scroll = useRef<ScrollViewInstance>(null);
  const places = useRef(new Map<string, { y: number; height: number }>());
  const view = useRef({ y: 0, height: 0 });
  useEffect(() => {
    const at = selected === null ? undefined : places.current.get(selected);
    const { y, height } = view.current;
    if (!at || !height) return;
    if (at.y < y + spacing.lg) scroll.current?.scrollTo({ y: at.y - spacing.lg });
    else if (at.y + at.height > y + height - spacing.lg) scroll.current?.scrollTo({ y: at.y + at.height - height + spacing.lg });
  }, [selected]);
  return (
    <ScrollView
      ref={scroll}
      onLayout={(e) => {
        view.current.height = e.nativeEvent.layout.height;
      }}
      onScroll={(e) => {
        view.current.y = e.nativeEvent.contentOffset.y;
      }}
      scrollEventThrottle={32}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.lg }}
    >
      {items.map(({ value, label }) => (
        <View key={value} onLayout={(e) => void places.current.set(value, e.nativeEvent.layout)}>
          <NavItem label={label} on={value === selected} open={() => onPick(value)} wordMax={16} />
        </View>
      ))}
    </ScrollView>
  );
}
