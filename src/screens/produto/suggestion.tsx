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

const added = (...names: string[]) =>
  toast.success(`${names.length > 1 ? 'Adicionados' : 'Adicionado'} ao carrinho: ${names.join(' e ')}`);

/**
 * Depois que um produto entrou no pedido: avisa e, antes, oferece o sugerido, se houver. O aviso espera a resposta, porque
 * ficaria atrás da janela. Aceito, o sugerido entra como item comum; com perguntas, abre a janela dele.
 */
export async function confirmAdded(name: string, product: CatalogProduct | null | undefined) {
  if (!product) return added(name);
  const yes = await dialog.confirm({
    title: `Você gostaria de ${product.name} para acompanhar?`,
    message: product.observation?.trim() || undefined,
    cover: <Cover productId={product.id} />,
    content: <Price variant="productPrice" oldVariant="body" value={product.price} old={product.originalPrice} />,
    cancelLabel: 'Não',
    confirmLabel: 'Sim',
  });
  if (yes && product.questions?.length) openProduct(product, undefined, true);
  else if (yes) {
    const { id: productId, groupName, price } = product;
    if (addToOrder({ productId, name: product.name, groupName, price, qty: 1, note: '', answers: [], asks: false })) {
      return added(name, product.name);
    }
  }
  added(name);
}
