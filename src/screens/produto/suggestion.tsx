import { router } from 'expo-router';

import type { CatalogProduct } from '@/api/types';
import { ProductPhoto } from '@/components/catalog-photo';
import { dialog } from '@/components/dialog';
import { openDrawer } from '@/components/order/drawer';
import { usePhotoPan } from '@/components/photo-pan';
import { Price } from '@/components/promo';

import { openProduct } from './open';
import { addToOrder } from './parts';

/** A foto passeia pelo quadro, como no cardápio: a faixa é larga e cortaria boa parte dela. */
function Cover({ productId }: { productId: number }) {
  usePhotoPan(true);
  return <ProductPhoto productId={productId} iconSize={72} pan style={{ flex: 1, borderRadius: 0, borderWidth: 0 }} />;
}

/** O item entrou: segue pedindo, no cardápio em que estava, ou vai ao carrinho, onde envia. Fechar a janela não muda de tela. */
async function askNext(...names: string[]) {
  const next = await dialog.show({
    title: `${names.length > 1 ? 'Adicionados' : 'Adicionado'} ao carrinho`,
    message: `${names.join(' e ')}. Quer continuar pedindo ou enviar o pedido?`,
    icon: 'carrinho',
    tone: 'success',
    actions: [
      { label: 'Continuar pedindo', value: 'menu', variant: 'secondary' },
      { label: 'Enviar pedido', value: 'cart', variant: 'primary' },
    ],
  });
  // Sem dizer o grupo, o cardápio abre no último escolhido. Do Início, um banner também abre produto.
  if (next === 'menu') router.dismissTo('/cardapio');
  if (next === 'cart') openDrawer('/revisar');
}

/**
 * Depois que um produto entrou no pedido: oferece o sugerido, se houver, e então pergunta o que fazer. Aceito, o sugerido
 * entra como item comum; com perguntas, abre a janela dele, e a pergunta fica para quando ele entrar.
 */
export async function confirmAdded(name: string, product: CatalogProduct | null | undefined) {
  if (!product) return askNext(name);
  const yes = await dialog.confirm({
    title: `Você gostaria de ${product.name} para acompanhar?`,
    message: product.observation?.trim() || undefined,
    cover: <Cover productId={product.id} />,
    content: <Price variant="productPrice" oldVariant="body" value={product.price} old={product.originalPrice} />,
    cancelLabel: 'Não',
    confirmLabel: 'Sim',
  });
  if (yes && product.questions?.length) return openProduct(product, undefined, true);
  if (yes) {
    const { id: productId, groupName, price } = product;
    if (addToOrder({ productId, name: product.name, groupName, price, qty: 1, note: '', answers: [], asks: false })) {
      return askNext(name, product.name);
    }
  }
  return askNext(name);
}
