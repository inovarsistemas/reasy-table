import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { GroupPhoto } from '@/components/catalog-photo';
import { LoadState } from '@/components/load-state';
import { TopBar } from '@/components/order/top-bar';
import { ThemedText } from '@/components/themed-text';
import { useConnection } from '@/connection/connection-provider';
import { TOP, useCategoriesQuery, useProductsQuery } from '@/data/queries';
import { spacing } from '@/theme';
import { itemsLabel } from '@/utils/format';

import { ProductRowCard } from './cardapio/product-card';

/** Quantos dos mais pedidos aparecem no Início; "Ver todos" abre o resto no Cardápio. */
const TOP_SHOWN = 6;

const openGroup = (grupo: string) => router.navigate({ pathname: '/cardapio', params: { grupo } });

function Section({ title, onSeeAll, children }: { title: string; onSeeAll?: () => void; children: ReactNode }) {
  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ThemedText variant="groupTitle" accessibilityRole="header">
          {title}
        </ThemedText>
        {onSeeAll ? (
          <Button variant="ghost" size="sm" title="Ver todos" accessibilityLabel={`Ver todos: ${title}`} onPress={onSeeAll} />
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -spacing.sm }}>{children}</View>
    </View>
  );
}

/** Os mais pedidos. Sem dados ou com erro não ocupa lugar: os grupos embaixo já levam ao cardápio. */
function TopProducts({ cell }: { cell: object }) {
  const items = useProductsQuery(TOP, '').data?.pages[0].data.slice(0, TOP_SHOWN) ?? [];
  if (!items.length) return null;
  return (
    <Section title="Mais pedidos" onSeeAll={() => openGroup(TOP)}>
      {items.map((p) => (
        <View key={p.id} style={cell}>
          <ProductRowCard product={p} />
        </View>
      ))}
    </Section>
  );
}

/** Começo do cardápio: os mais pedidos e os grupos. */
export function Inicio() {
  const { storeName } = useConnection();
  const categories = useCategoriesQuery();
  const columns = useWindowDimensions().width >= 900 ? 3 : 2;
  const cell = { width: `${100 / columns}%`, padding: spacing.sm } as const;
  return (
    <View style={{ flex: 1 }}>
      <TopBar>
        <ThemedText
          variant="pageTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={{ flexShrink: 1, marginLeft: spacing.x4 }}
        >
          {storeName}
        </ThemedText>
      </TopBar>
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.x6, paddingVertical: spacing.x4, gap: spacing.x5 }}>
        {categories.data ? (
          <>
            {categories.data.topCount > 0 ? <TopProducts cell={cell} /> : null}
            <Section title="Grupos">
              {categories.data.groups.map((g) => (
                <View key={g.name} style={cell}>
                  <Card
                    onPress={() => openGroup(g.name)}
                    accessibilityLabel={`${g.name}, ${itemsLabel(g.count)}`}
                    style={{ height: 96, flexDirection: 'row', alignItems: 'center' }}
                  >
                    <GroupPhoto
                      imageGroupId={g.imageGroupId ?? null}
                      icon="talheres"
                      style={{ width: 96, height: '100%', borderRadius: 0, borderWidth: 0 }}
                    />
                    <View style={{ flex: 1, padding: spacing.xxl, gap: spacing.xxs }}>
                      <ThemedText variant="productName" numberOfLines={2}>
                        {g.name}
                      </ThemedText>
                      <ThemedText variant="caption">{itemsLabel(g.count)}</ThemedText>
                    </View>
                  </Card>
                </View>
              ))}
            </Section>
          </>
        ) : (
          <LoadState
            label="Carregando cardápio…"
            message="O cardápio não carregou."
            error={categories.error}
            retrying={categories.isFetching}
            onRetry={() => void categories.refetch()}
          />
        )}
      </ScrollView>
    </View>
  );
}
