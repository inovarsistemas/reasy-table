import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';

import type { CatalogProduct } from '@/api/types';
import type { Line } from '@/cart/logic';

/** `line`: o item do pedido que está sendo editado; ausente ao adicionar. */
export type OpenProduct = { product: CatalogProduct; line?: Line };

let current: OpenProduct | null = null;
const listeners = new Set<() => void>();
const set = (next: OpenProduct | null) => {
  current = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

const openScreen = (p: Omit<CatalogProduct, 'questions'>, line?: Line, suggested?: boolean) => {
  set(null);
  router.push({
    pathname: '/produto/[codigo]',
    params: {
      codigo: String(p.id),
      nome: p.name,
      preco: String(p.price),
      grupo: p.groupName,
      ...(line ? { linha: line.id } : {}),
      ...(suggested ? { sugerido: '1' } : {}),
    },
  });
};

/** Com perguntas abre a tela do produto; sem perguntas, a janela por cima do cardápio. */
export function openProduct(product: CatalogProduct, line?: Line, suggested?: boolean) {
  if (product.questions?.length) openScreen(product, line, suggested);
  else set({ product, line });
}

export function editLine(line: Line) {
  const product = { id: line.productId, name: line.name, price: line.price, groupName: line.groupName };
  if (line.asks) openScreen(product, line);
  else set({ product, line });
}

export const closeProduct = () => set(null);

/** O produto da janela aberta, ou null. */
export const useProductDialog = () => useSyncExternalStore(subscribe, () => current, () => current);
