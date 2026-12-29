import { View } from 'react-native';

import type { CatalogProduct } from '@/api/types';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { Price, priceLabel, PromoBadge } from '@/components/promo';
import { ThemedText } from '@/components/themed-text';
import { openProduct } from '@/screens/produto/open';
import { spacing } from '@/theme';

const label = (p: CatalogProduct) => `${p.name}, ${priceLabel(p)}`;

/** Linha do Cardápio, na largura toda: foto, nome com a observação do cadastro embaixo e o preço à direita, na linha do nome. */
export function ProductCard({ product }: { product: CatalogProduct }) {
  const observation = product.observation?.trim();
  return (
    <Card
      onPress={() => openProduct(product)}
      accessibilityLabel={observation ? `${label(product)}, ${observation}` : label(product)}
      style={{ minHeight: 132, flexDirection: 'row' }}
    >
      <View style={{ width: 160 }}>
        <ProductPhoto productId={product.id} iconSize={32} style={{ flex: 1, borderRadius: 0, borderWidth: 0 }} />
        {product.originalPrice != null ? <PromoBadge /> : null}
      </View>
      <View style={{ flex: 1, padding: spacing.x3, gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: spacing.x3 }}>
          <ThemedText variant="total" numberOfLines={2} style={{ flex: 1 }}>
            {product.name}
          </ThemedText>
          <Price variant="total" value={product.price} old={product.originalPrice} />
        </View>
        {observation ? (
          <ThemedText variant="bodySecondary" numberOfLines={3}>
            {observation}
          </ThemedText>
        ) : null}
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
      style={{ height: 128, flexDirection: 'row' }}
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
        <Price variant="total" value={product.price} old={product.originalPrice} />
      </View>
      <View style={{ width: 84 }}>
        <ProductPhoto productId={product.id} iconSize={28} style={{ flex: 1, borderRadius: 0, borderWidth: 0 }} />
        {product.originalPrice != null ? <PromoBadge ribbon /> : null}
      </View>
    </Card>
  );
}
