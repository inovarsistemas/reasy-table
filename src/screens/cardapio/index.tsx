import { FlashList } from '@shopify/flash-list';
import { usePathname } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Button } from '@/components/button';
import { LoadState } from '@/components/load-state';
import { TopBar } from '@/components/order/top-bar';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { categoryOf, useMenu } from '@/data/menu';
import { useCategoriesQuery, useProductsQuery } from '@/data/queries';
import { spacing, useTheme } from '@/theme';
import { useDebounced } from '@/utils/use-debounced';

import { GroupList, groupItems } from './group-list';
import { ProductCard } from './product-card';

const GROUPS_WIDTH = 160;

/** Lista de produtos de um grupo ou de uma busca. A próxima página de 100 carrega sozinha perto do fim. */
function ProductList({ group, search }: { group: string; search: string }) {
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
      contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.x5 }}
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

/** Cardápio: grupos à esquerda e os produtos do grupo escolhido, um por linha. '' = o primeiro grupo. */
export function Cardapio({ group, onPick }: { group: string; onPick: (group: string) => void }) {
  const { colors } = useTheme();
  const categories = useCategoriesQuery();
  const menu = useMenu();
  const data = categories.data;
  const items = data ? groupItems(data, categoryOf(menu, group)) : [];
  // O grupo pode ter saído do cardápio (ou a promoção ter acabado) depois de escolhido: vai para o primeiro.
  const known = !data || items.some((i) => i.value === group) ? group : (items[0]?.value ?? '');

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
  return (
    <View style={{ flex: 1 }}>
      <TopBar>
        <View style={{ flex: 1 }}>
          <TextField
            label="Busca"
            hideLabel
            minimal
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
      </TopBar>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View
          style={{
            width: GROUPS_WIDTH,
            backgroundColor: colors.bgDark,
            // Separa do menu lateral, que tem o mesmo fundo.
            borderLeftWidth: 1,
            borderLeftColor: colors.darkBorder,
          }}
        >
          {data ? (
            <GroupList items={items} selected={search ? null : known} onPick={pick} />
          ) : (
            <LoadState
              dark
              label="Carregando grupos…"
              message="O cardápio não carregou."
              error={categories.error}
              retrying={categories.isFetching}
              onRetry={() => void categories.refetch()}
            />
          )}
        </View>
        <View style={{ flex: 1 }}>
          {/* A busca vale para o cardápio inteiro, não só para o grupo aberto. */}
          {search ? (
            <ProductList key="busca" group="" search={search} />
          ) : known ? (
            <ProductList key={known} group={known} search="" />
          ) : data ? (
            <ThemedText variant="bodySecondary" style={{ padding: spacing.x4 }}>
              Nenhum produto no cardápio.
            </ThemedText>
          ) : null}
        </View>
      </View>
    </View>
  );
}
