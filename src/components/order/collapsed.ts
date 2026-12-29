import { useSyncExternalStore } from 'react';

import { useCart } from '@/cart/store';

let collapsed = false;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function setOrderCollapsed(next: boolean) {
  if (next === collapsed) return;
  collapsed = next;
  listeners.forEach((l) => l());
}

/** "Meu pedido" recolhido pelo cliente. Com um envio a confirmar ele fica aberto: é ali que se resolve. */
export function useOrderCollapsed() {
  const { locked } = useCart();
  return useSyncExternalStore(subscribe, () => collapsed, () => collapsed) && !locked;
}
