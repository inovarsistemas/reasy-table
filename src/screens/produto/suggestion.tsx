import type { CatalogProduct } from '@/api/types';
import { ProductPhoto } from '@/components/catalog-photo';
import { dialog } from '@/components/dialog';
import { usePhotoPan } from '@/components/photo-pan';
import { Price } from '@/components/promo';
import { toast } from '@/components/toast';

import { openProduct } from './open';
import { addToOrder } from './parts';

/** A foto passeia pelo quadro, como no cardápio: a faixa é larga e cortaria boa parte dela. */
function Cover({ productId }: { productId: number }) {
  usePhotoPan(true);
  return <ProductPhoto productId={productId} iconSize={72} pan style={{ flex: 1, borderRadius: 0, borderWidth: 0 }} />;
}

/** Oferece o produto sugerido depois que outro entrou no pedido. Aceito, entra como item comum; com perguntas, abre a janela dele. */
export async function offerSuggestion(product: CatalogProduct | null | undefined) {
  if (!product) return;
  const yes = await dialog.confirm({
    title: `Você gostaria de ${product.name} para acompanhar?`,
    message: product.observation?.trim() || undefined,
    cover: <Cover productId={product.id} />,
    content: <Price variant="productPrice" oldVariant="body" value={product.price} old={product.originalPrice} />,
    cancelLabel: 'Não',
    confirmLabel: 'Sim',
  });
  if (!yes) return;
  if (product.questions?.length) return openProduct(product, undefined, true);
  const { id: productId, name, groupName, price } = product;
  if (addToOrder({ productId, name, groupName, price, qty: 1, note: '', answers: [], asks: false })) {
    toast.success(`${name} no carrinho`);
  }
}
