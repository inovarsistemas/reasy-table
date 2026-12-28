/** O pedido em montagem deste tablet, salvo no aparelho: sobrevive a fechar o app e a uma queda no meio do envio. */
import { randomUUID } from 'expo-crypto';
import { Storage } from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

import { LIMITS, type CatalogProduct } from '@/api/types';

import {
  cartCount,
  cartTotal,
  emptyCart,
  parseCart,
  removeLine,
  reprice,
  saveLine,
  setQty,
  startSend,
  type Cart,
  type Line,
  type LineInput,
} from './logic';

const KEY = 'cart.v1';

function load(): Cart {
  try {
    return parseCart(Storage.getItemSync(KEY));
  } catch {
    return emptyCart;
  }
}

let state: Cart = load();
const listeners = new Set<() => void>();

function set(next: Cart) {
  if (next === state) return;
  state = next;
  try {
    Storage.setItemSync(KEY, JSON.stringify(next));
  } catch {
    // Gravar falhar não pode travar o cliente: o que está em memória continua valendo.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const cart = {
  get: () => state,
  /** false: não coube (o PDV aceita até 50 itens diferentes por envio) ou há um envio a confirmar. */
  saveLine: (line: LineInput): boolean => {
    const next = saveLine(state, line);
    if (next === state || next.lines.length > LIMITS.launchItemsMax) return false;
    set(next);
    return true;
  },
  setQty: (id: string, qty: number) => set(setQty(state, id, qty)),
  removeLine: (id: string) => set(removeLine(state, id)),
  reprice: (product: CatalogProduct) => set(reprice(state, product)),
  /** Trava o pedido e grava a chave do envio antes de ele sair. */
  startSend: (comanda: number | null) => {
    const next = startSend(state, comanda, randomUUID);
    if (!state.pending) set(next);
    return next.pending;
  },
  /** O PDV recusou de vez: libera para mudar os itens. */
  unlock: () => set({ ...state, pending: null }),
  /** Terminou o envio: fica só o que não entrou, livre para mudar. */
  finishSend: (kept: Line[]) => set({ lines: kept, pending: null }),
  clear: () => set(emptyCart),
};

export function useCart() {
  const c = useSyncExternalStore(subscribe, cart.get, cart.get);
  return { lines: c.lines, locked: !!c.pending, pendingComanda: c.pending?.body.comandaNumber ?? null, count: cartCount(c.lines), total: cartTotal(c.lines) };
}
