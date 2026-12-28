/** A mesa deste tablet: fica salva no aparelho e só muda nos ajustes, com o PIN. */
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

import { useConnection } from '@/connection/connection-provider';

import { openGate, tryPin } from './pin';
import { loadTable, saveTable, type StoredTable } from './storage';

type TableContextValue = {
  status: 'loading' | 'unset' | 'set';
  number: number | null;
  /** Primeira escolha: a mesa e o PIN dos ajustes. */
  setUp: (number: number, pin: string) => Promise<void>;
  changeNumber: (number: number) => Promise<void>;
  changePin: (pin: string) => Promise<void>;
  /** Confere o PIN. Com muitos erros seguidos, trava por um tempo (`lockedUntil`). */
  unlock: (pin: string) => { ok: boolean; lockedUntil: number };
};

const TableContext = createContext<TableContextValue | null>(null);

export function TableProvider({ children }: { children: ReactNode }) {
  const { pairing } = useConnection();
  // undefined: ainda lendo o SecureStore.
  const [stored, setStored] = useState<StoredTable | null | undefined>(undefined);
  const gate = useRef(openGate);

  useEffect(() => {
    loadTable()
      .then(setStored)
      .catch(() => setStored(null));
  }, []);

  const centralId = pairing?.centralId ?? null;
  const table = stored && stored.centralId === centralId ? stored : null;

  const store = async (next: StoredTable) => {
    await saveTable(next);
    setStored(next);
  };
  const change = (part: Partial<StoredTable>) =>
    table ? store({ ...table, ...part }) : Promise.reject(new Error('Tablet sem mesa.'));

  const value: TableContextValue = {
    status: stored === undefined ? 'loading' : table ? 'set' : 'unset',
    number: table?.number ?? null,
    setUp: (number, pin) =>
      centralId ? store({ number, pin, centralId }) : Promise.reject(new Error('Tablet sem pareamento.')),
    changeNumber: (number) => change({ number }),
    changePin: (pin) => change({ pin }),
    unlock: (typed) => {
      if (!table) return { ok: false, lockedUntil: 0 };
      const result = tryPin(gate.current, typed, table.pin, Date.now());
      gate.current = result.gate;
      return { ok: result.ok, lockedUntil: result.gate.lockedUntil };
    },
  };

  return <TableContext value={value}>{children}</TableContext>;
}

export function useTable() {
  const ctx = use(TableContext);
  if (!ctx) throw new Error('useTable precisa estar dentro de <TableProvider>');
  return ctx;
}
