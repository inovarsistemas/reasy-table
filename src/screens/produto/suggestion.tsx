import { View } from 'react-native';

import type { CatalogProduct } from '@/api/types';
import { ProductPhoto } from '@/components/catalog-photo';
import { dialog } from '@/components/dialog';
import { Price } from '@/components/promo';
import { ThemedText } from '@/components/themed-text';
import { toast } from '@/components/toast';
import { spacing } from '@/theme';

import { openProduct } from './open';
import { addToOrder } from './parts';

function Suggestion({ product }: { product: CatalogProduct }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.x3 }}>
      <ProductPhoto productId={product.id} iconSize={36} style={{ width: 128, height: 104 }} />
      <View style={{ flex: 1, gap: spacing.sm }}>
        <ThemedText variant="total" numberOfLines={3}>
          {product.name}
        </ThemedText>
        <Price variant="total" value={product.price} old={product.originalPrice} />
      </View>
    </View>
  );
}

/** Oferece o produto sugerido depois que outro entrou no pedido. Aceito, entra como item comum; com perguntas, abre a tela dele. */
export async function offerSuggestion(product: CatalogProduct | null | undefined) {
  if (!product) return;
  const yes = await dialog.confirm({
    title: 'Que tal adicionar também?',
    content: <Suggestion product={product} />,
    cancelLabel: 'Agora não',
    confirmLabel: product.questions?.length ? 'Escolher opções' : 'Adicionar',
  });
  if (!yes) return;
  if (product.questions?.length) return openProduct(product, undefined, true);
  const { id: productId, name, groupName, price } = product;
  if (addToOrder({ productId, name, groupName, price, qty: 1, note: '', answers: [], asks: false })) {
    toast.success(`${name} no carrinho`);
  }
}
