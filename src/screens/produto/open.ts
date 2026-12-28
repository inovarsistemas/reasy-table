import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';

import type { CatalogProduct } from '@/api/types';

let current: CatalogProduct | null = null;
const listeners = new Set<() => void>();
const set = (product: CatalogProduct | null) => {
  current = product;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Com perguntas abre a tela do produto; sem perguntas, a janela por cima do cardápio. */
export function openProduct(product: CatalogProduct) {
  if (!product.questions?.length) return set(product);
  router.push({
    pathname: '/produto/[codigo]',
    params: { codigo: String(product.id), nome: product.name, preco: String(product.price), grupo: product.groupName },
  });
}

export const closeProduct = () => set(null);

/** O produto da janela aberta, ou null. */
export const useProductDialog = () => useSyncExternalStore(subscribe, () => current, () => current);
