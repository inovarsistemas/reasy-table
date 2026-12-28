import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/button';
import { LoadState } from '@/components/load-state';
import { useOrderPanelWidth } from '@/components/order/panel';
import { ThemedText } from '@/components/themed-text';
import { TOP, useCategoriesQuery, useProductsQuery } from '@/data/queries';
import { spacing, useTheme } from '@/theme';
import { itemsLabel } from '@/utils/format';

import { GroupList } from './group-list';
import { ProductCard } from './product-card';

const GROUPS_WIDTH = 232;
/** Menu lateral + coluna de grupos. */
const SIDE = 96 + GROUPS_WIDTH;
/** Largura mínima de um cartão; daí sai o número de colunas. */
const CARD_MIN = 250;

/** Grade de produtos de um grupo. A próxima página de 100 carrega sozinha perto do fim. */
function ProductGrid({ group, title }: { group: string; title: string }) {
  const { colors } = useTheme();
  const columns = Math.max(1, Math.floor((useWindowDimensions().width - SIDE - useOrderPanelWidth()) / CARD_MIN));
  const products = useProductsQuery(group || undefined, '');
  const items = products.data?.pages.flatMap((p) => p.data) ?? [];

  if (!products.data) {
    return (
      <LoadState
        label="Carregando produtos…"
        message="O cardápio não carregou."
        error={products.error}
        retrying={products.isFetching}
        onRetry={() => void products.refetch()}
      />
    );
  }
  const loadMore = () => {
    if (products.hasNextPage && !products.isFetchingNextPage) void products.fetchNextPage();
  };
  return (
    <FlashList
      key={columns}
      data={items}
      numColumns={columns}
      keyExtractor={(p) => String(p.id)}
      renderItem={({ item }) => (
        <View style={{ padding: spacing.md }}>
          <ProductCard product={item} />
        </View>
      )}
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.x5 }}
      ListHeaderComponent={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'baseline',
            gap: spacing.lg,
            paddingHorizontal: spacing.md,
            paddingTop: spacing.x5,
            paddingBottom: spacing.sm,
          }}
        >
          <ThemedText variant="groupTitle" accessibilityRole="header">
            {title}
          </ThemedText>
          <ThemedText variant="caption">{itemsLabel(products.data.pages[0].total)}</ThemedText>
        </View>
      }
      ListEmptyComponent={
        <ThemedText variant="bodySecondary" style={{ padding: spacing.md }}>
          Nenhum produto neste grupo.
        </ThemedText>
      }
      ListFooterComponent={
        products.isFetchingNextPage ? (
          <ActivityIndicator color={colors.action} accessibilityLabel="Carregando mais produtos" style={{ padding: spacing.x3 }} />
        ) : products.isFetchNextPageError ? (
          <Button
            variant="secondary"
            title="Não carregou. Tentar de novo"
            onPress={loadMore}
            style={{ alignSelf: 'center', marginTop: spacing.x3 }}
          />
        ) : null
      }
    />
  );
}

/** Cardápio: grupos à esquerda e os produtos do grupo escolhido em grade. '' = todos. */
export function Cardapio({ group, onPick }: { group: string; onPick: (group: string) => void }) {
  const { colors } = useTheme();
  const categories = useCategoriesQuery();
  const data = categories.data;
  // O grupo pode ter saído do cardápio depois de escolhido: volta para todos.
  const known = !data || group === TOP ? group : data.groups.some((g) => g.name === group) ? group : '';
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View
        style={{
          width: GROUPS_WIDTH,
          backgroundColor: colors.bgSurface,
          borderRightWidth: 1,
          borderRightColor: colors.borderDefault,
        }}
      >
        <ThemedText
          variant="dialogTitle"
          accessibilityRole="header"
          style={{
            paddingHorizontal: spacing.x3,
            paddingTop: spacing.x5,
            paddingBottom: spacing.xxl,
            borderBottomWidth: 1,
            borderBottomColor: colors.borderDefault,
          }}
        >
          Cardápio
        </ThemedText>
        {data ? (
          <GroupList categories={data} selected={known} onPick={onPick} />
        ) : (
          <LoadState
            label="Carregando grupos…"
            message="O cardápio não carregou."
            error={categories.error}
            retrying={categories.isFetching}
            onRetry={() => void categories.refetch()}
          />
        )}
      </View>
      <View style={{ flex: 1 }}>
        <ProductGrid key={known} group={known} title={known === TOP ? 'Mais pedidos' : known || 'Todos'} />
      </View>
    </View>
  );
}
