import { useSyncExternalStore } from 'react';

import type { CatalogProduct } from '@/api/types';
import type { Line } from '@/cart/logic';

export type OpenProduct = {
  product: CatalogProduct;
  /** O item do pedido que está sendo editado; ausente ao adicionar. */
  line?: Line;
  /** Veio de uma sugestão: não oferece outra em seguida. */
  suggested?: boolean;
  /** Tem perguntas. Editando, o produto ainda não chegou com elas. */
  asks?: boolean;
};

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

/** Abre a janela do produto por cima da tela da vez. Com perguntas, ela pergunta uma por passo. */
export function openProduct(product: CatalogProduct, line?: Line, suggested?: boolean) {
  set({ product, line, suggested, asks: !!product.questions?.length });
}

export function editLine(line: Line) {
  const product = { id: line.productId, name: line.name, price: line.price, groupName: line.groupName };
  set({ product, line, asks: line.asks });
}

export const closeProduct = () => set(null);

/** O produto da janela aberta, ou null. */
export const useProductDialog = () => useSyncExternalStore(subscribe, () => current, () => current);
