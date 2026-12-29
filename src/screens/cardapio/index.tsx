import { FlashList } from '@shopify/flash-list';
import { usePathname } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Button } from '@/components/button';
import { LoadState } from '@/components/load-state';
import { useOrderCollapsed } from '@/components/order/collapsed';
import { useOrderBeside } from '@/components/order/panel';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { TOP, useCategoriesQuery, useProductsQuery } from '@/data/queries';
import { controlHeight, spacing, useTheme } from '@/theme';
import { itemsLabel } from '@/utils/format';
import { useDebounced } from '@/utils/use-debounced';

import { GroupList } from './group-list';
import { ProductCard } from './product-card';

const GROUPS_WIDTH = 232;

/** Lista de produtos de um grupo ou de uma busca. A próxima página de 100 carrega sozinha perto do fim. */
function ProductList({ group, search, title }: { group: string; search: string; title: string }) {
  const { colors } = useTheme();
  const products = useProductsQuery(group || undefined, search);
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
      // Outra busca começa do topo.
      key={search}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      data={items}
      keyExtractor={(p) => String(p.id)}
      renderItem={({ item }) => (
        <View style={{ paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}>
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
            paddingTop: spacing.x3,
            paddingBottom: spacing.sm,
          }}
        >
          <ThemedText variant="groupTitle" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </ThemedText>
          <ThemedText variant="caption">{itemsLabel(products.data.pages[0].total)}</ThemedText>
        </View>
      }
      ListEmptyComponent={
        <ThemedText variant="bodySecondary" style={{ padding: spacing.md }}>
          {search ? 'Nada encontrado. Confira o nome ou escolha um grupo ao lado.' : 'Nenhum produto neste grupo.'}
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

/** Cardápio: grupos à esquerda e os produtos do grupo escolhido, um por linha. '' = todos. */
export function Cardapio({ group, onPick }: { group: string; onPick: (group: string) => void }) {
  const { colors } = useTheme();
  const categories = useCategoriesQuery();
  const data = categories.data;
  // O grupo pode ter saído do cardápio depois de escolhido: volta para todos.
  const known = !data || group === TOP ? group : data.groups.some((g) => g.name === group) ? group : '';

  const [query, setQuery] = useState('');
  const debounced = useDebounced(query.trim(), 300);
  // Apagar o texto volta ao grupo na hora.
  const search = query.trim() ? debounced : '';
  // A aba fica montada: quem foi ao Início volta ao cardápio sem a busca antiga. Abrir um produto não apaga a busca.
  if (usePathname() === '/inicio' && query) setQuery('');
  const pick = (g: string) => {
    setQuery('');
    onPick(g);
  };
  const beside = useOrderBeside();
  const floatingButton = useOrderCollapsed() && beside;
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
          <GroupList categories={data} selected={search ? null : known} onPick={pick} />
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
        <View
          style={{
            paddingTop: spacing.xxl,
            paddingLeft: spacing.x4,
            // Recolhido, o botão de abrir "Meu pedido" flutua neste canto, na mesma altura.
            paddingRight: floatingButton ? spacing.xxl + controlHeight.md + spacing.xl : spacing.x4,
          }}
        >
          <TextField
            label="Busca"
            hideLabel
            value={query}
            onChangeText={setQuery}
            icon="pesquisar"
            clearable
            placeholder="Buscar no cardápio"
            autoCorrect={false}
            maxLength={60}
            returnKeyType="search"
          />
        </View>
        {/* A busca vale para o cardápio inteiro, não só para o grupo aberto. */}
        {search ? (
          <ProductList key="busca" group="" search={search} title={`Resultados para “${search}”`} />
        ) : (
          <ProductList key={known} group={known} search="" title={known === TOP ? 'Mais pedidos' : known || 'Todos'} />
        )}
      </View>
    </View>
  );
}
