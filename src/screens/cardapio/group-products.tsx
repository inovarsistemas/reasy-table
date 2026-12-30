import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import type { CatalogProduct } from '@/api/types';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ThemedText } from '@/components/themed-text';
import { useGroupsProducts } from '@/data/queries';
import { spacing, useTheme } from '@/theme';

import type { GroupItem } from './group-list';
import { CARD_HEIGHT, ProductCard } from './product-card';

/** Meio cartão abaixo do topo: a ponta que sobra do último produto não segura a marca no grupo que já passou. */
const LEAD = CARD_HEIGHT / 2;

/** Um lugar na lista: o nome do grupo que começa, um produto, o espaço de um que ainda não chegou ou o aviso de um grupo. */
type Row = { key: string; group: string; title?: string; product?: CatalogProduct; notice?: 'empty' | 'error' };

type Props = {
  /** Os grupos da coluna ao lado, na ordem. */
  groups: GroupItem[];
  selected: string;
  /** A rolagem chegou a outro grupo. */
  onReach: (group: string) => void;
};

/**
 * Os produtos de todos os grupos da coluna, em sequência: rolar até o fim de um entra no próximo, e a coluna acompanha.
 * Escolher um grupo pula para ele. Só os grupos por perto carregam; os outros guardam o lugar pela contagem do PDV.
 */
export function GroupProducts({ groups, selected, onReach }: Props) {
  const { colors } = useTheme();
  const results = useGroupsProducts(groups.map((g) => g.value), groups.findIndex((g) => g.value === selected));
  const productRows = ({ value: group, count }: GroupItem, i: number): Row[] => {
    const { data, isError } = results[i];
    const products = data?.pages.flatMap((p) => p.data);
    // A chave é a posição: o produto entra no lugar que estava guardado e a lista não pula.
    if (products?.length) return products.map((product, n) => ({ key: `${group}:${n}`, group, product }));
    if (products || isError) return [{ key: `${group}:0`, group, notice: products ? 'empty' : 'error' }];
    return Array.from({ length: Math.max(1, count) }, (_, n) => ({ key: `${group}:${n}`, group }));
  };
  // O nome separa um grupo do anterior; o primeiro não tem de quem se separar.
  const rows = groups.flatMap((g, i): Row[] => [
    ...(i ? [{ key: `${g.value}:titulo`, group: g.value, title: g.label }] : []),
    ...productRows(g, i),
  ]);

  const list = useRef<FlashListRef<Row>>(null);
  // Só o dedo muda o grupo: um pulo passa por outros grupos e, no fim da lista, pode nem chegar ao topo.
  const dragging = useRef(false);
  const seen = useRef(selected);
  const reached = useRef(selected);
  const pending = useRef(new Set<string>());
  useEffect(() => {
    if (selected === seen.current) return;
    seen.current = selected;
    // Veio da própria rolagem: já está nele.
    if (selected === reached.current) return pending.current.clear();
    if (pending.current.has(selected)) return;
    pending.current.clear();
    reached.current = selected;
    dragging.current = false;
    void list.current?.scrollToIndex({ index: rows.findIndex((r) => r.group === selected), animated: false });
  }, [selected, rows]);

  const onScroll = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const ref = list.current;
    if (!dragging.current || !ref) return;
    const y = e.contentOffset.y;
    const height = e.layoutMeasurement.height;
    const max = e.contentSize.height - height;
    if (max <= 0) return;
    // Vale o que está quase no topo da tela. Perto do fim a linha desce até embaixo, para os últimos grupos também terem a vez.
    const ramp = Math.min(max, height);
    const near = Math.min(1, Math.max(0, (y - max + ramp) / ramp));
    const line = y + LEAD + (height - LEAD) * near - ref.getFirstItemOffset();
    const { startIndex, endIndex } = ref.computeVisibleIndices();
    let i = Math.max(0, startIndex);
    for (; i < endIndex; i++) {
      const at = ref.getLayout(i);
      if (at && at.y + at.height > line) break;
    }
    const group = rows[i]?.group;
    if (!group || group === reached.current) return;
    reached.current = group;
    pending.current.add(group);
    onReach(group);
  };

  return (
    <FlashList
      ref={list}
      data={rows}
      initialScrollIndex={rows.findIndex((r) => r.group === selected) || undefined}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      keyExtractor={(r) => r.key}
      getItemType={(r) => (r.title ? 'title' : r.product ? 'product' : (r.notice ?? 'loading'))}
      renderItem={({ item }) => (
        <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}>
          {item.title ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.x3, paddingTop: spacing.x3 }}>
              <ThemedText variant="groupTitle" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>
                {item.title}
              </ThemedText>
              <View style={{ flex: 1, minWidth: spacing.x7, height: 1, backgroundColor: colors.ink300 }} />
            </View>
          ) : item.product ? (
            <ProductCard product={item.product} />
          ) : item.notice === 'empty' ? (
            <ThemedText variant="bodySecondary">Nenhum produto neste grupo.</ThemedText>
          ) : item.notice === 'error' ? (
            <View style={{ alignItems: 'center', gap: spacing.xl, paddingVertical: spacing.x4 }}>
              <ThemedText variant="bodySecondary">O cardápio não carregou.</ThemedText>
              <Button
                variant="secondary"
                title="Tentar de novo"
                onPress={() => void results[groups.findIndex((g) => g.value === item.group)]?.refetch()}
              />
            </View>
          ) : (
            <Card style={{ height: CARD_HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator color={colors.action} accessibilityLabel="Carregando produtos" />
            </Card>
          )}
        </View>
      )}
      onScrollBeginDrag={() => {
        dragging.current = true;
      }}
      onScroll={onScroll}
      scrollEventThrottle={32}
      contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.x5 }}
    />
  );
}
