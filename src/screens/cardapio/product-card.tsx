import { View } from 'react-native';

import type { CatalogProduct } from '@/api/types';
import { Card } from '@/components/card';
import { ProductPhoto } from '@/components/catalog-photo';
import { NewBadge, Price, priceLabel } from '@/components/promo';
import { ThemedText } from '@/components/themed-text';
import { openProduct } from '@/screens/produto/open';
import { spacing } from '@/theme';

/** Altura mínima, e a mais comum: só uma descrição de três linhas passa dela. */
export const CARD_HEIGHT = 132;

const label = (p: CatalogProduct) => `${p.name}, ${p.isNew ? 'novidade, ' : ''}${priceLabel(p)}`;

/** Linha do Cardápio, na largura toda: foto, nome com a observação do cadastro embaixo e o preço à direita, na linha do nome. */
export function ProductCard({ product }: { product: CatalogProduct }) {
  const observation = product.observation?.trim();
  return (
    <Card
      onPress={() => openProduct(product)}
      accessibilityLabel={observation ? `${label(product)}, ${observation}` : label(product)}
      style={{ minHeight: CARD_HEIGHT, flexDirection: 'row' }}
    >
      <View style={{ width: 160 }}>
        <ProductPhoto productId={product.id} iconSize={32} pan style={{ flex: 1, borderRadius: 0, borderWidth: 0 }} />
        <NewBadge isNew={product.isNew} />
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
