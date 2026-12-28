import { View } from 'react-native';

import type { CatalogProduct } from '@/api/types';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { ThemedText } from '@/components/themed-text';
import { openProduct } from '@/screens/produto/open';
import { spacing } from '@/theme';
import { brl } from '@/utils/format';

const label = (p: CatalogProduct) => `${p.name}, ${brl(p.price)}`;

/** Cartão da grade: foto em cima, nome e preço embaixo. */
export function ProductCard({ product }: { product: CatalogProduct }) {
  return (
    <Card onPress={() => openProduct(product)} accessibilityLabel={label(product)}>
      <ProductPhoto productId={product.id} iconSize={40} style={{ height: 150, borderRadius: 0, borderWidth: 0 }} />
      <View style={{ paddingHorizontal: spacing.xxl, paddingVertical: spacing.xl, gap: spacing.sm }}>
        {/* Altura de duas linhas sempre, para os preços da fileira ficarem alinhados. */}
        <ThemedText variant="productName" numberOfLines={2} style={{ minHeight: 36 }}>
          {product.name}
        </ThemedText>
        <ThemedText variant="total">{brl(product.price)}</ThemedText>
      </View>
    </Card>
  );
}

/** Cartão deitado do Início: nome e preço à esquerda, foto à direita. */
export function ProductRowCard({ product }: { product: CatalogProduct }) {
  return (
    <Card
      onPress={() => openProduct(product)}
      accessibilityLabel={label(product)}
      style={{ height: 108, flexDirection: 'row' }}
    >
      {/* Margem menor do lado da foto: com a fonte do aparelho aumentada, uma palavra longa ainda cabe inteira. */}
      <View
        style={{
          flex: 1,
          paddingLeft: spacing.xxl,
          paddingRight: spacing.md,
          paddingVertical: spacing.xl,
          justifyContent: 'space-between',
        }}
      >
        <ThemedText variant="productName" numberOfLines={3}>
          {product.name}
        </ThemedText>
        <ThemedText variant="total">{brl(product.price)}</ThemedText>
      </View>
      <ProductPhoto productId={product.id} iconSize={28} style={{ width: 84, borderRadius: 0, borderWidth: 0 }} />
    </Card>
  );
}
