import type { ReactNode } from 'react';

import type { Tone } from '@/theme';

import type { IconName } from '../icon';

export type DialogAction = {
  label: string;
  /** Valor devolvido pela Promise quando esta ação é tocada. Padrão: o próprio label. */
  value?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
};

export type DialogOptions = {
  title: string;
  message?: string;
  /** Entre o texto e os botões. */
  content?: ReactNode;
  icon?: IconName;
  tone?: Tone;
  /** Uma ação ocupa a largura toda; duas ficam lado a lado (a primeira à esquerda); três ou mais, empilhadas; se não couberem, rolam, e as `ghost` ficam sempre à vista. */
  actions: DialogAction[];
  /** Mostra − 1 +. A ação `confirm` devolve o número escolhido no lugar do value. max null: sem limite. */
  quantity?: { max: number | null };
  /** Voltar do Android ou tocar fora fecha e devolve null. Padrão: true. */
  dismissable?: boolean;
};

type Entry = { id: number; options: DialogOptions; resolve: (value: string | null) => void };

let queue: Entry[] = [];
let seq = 0;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** O diálogo na tela agora (o primeiro da fila). */
export function current(): Entry | undefined {
  return queue[0];
}

/** Fecha o diálogo da vez e mostra o próximo da fila. */
export function settle(id: number, value: string | null) {
  const entry = queue.find((e) => e.id === id);
  if (!entry) return;
  queue = queue.filter((e) => e !== entry);
  emit();
  entry.resolve(value);
}

function show(options: DialogOptions) {
  return new Promise<string | null>((resolve) => {
    queue = [...queue, { id: ++seq, options, resolve }];
    emit();
  });
}

/**
 * Diálogo do app no lugar do Alert do sistema. Funciona dentro e fora de componentes;
 * precisa do <DialogHost /> montado uma vez no layout raiz.
 */
export const dialog = {
  /** Diálogo com ações livres. Resolve com o value da ação tocada, ou null se foi dispensado. */
  show,

  /** Aviso com um botão. Resolve quando a pessoa fecha. */
  async alert(o: { title: string; message?: string; icon?: IconName; tone?: Tone; okLabel?: string }) {
    await show({
      title: o.title,
      message: o.message,
      icon: o.icon,
      tone: o.tone,
      actions: [{ label: o.okLabel ?? 'OK', variant: 'primary' }],
    });
  },

  /** Pergunta quantos. null se a pessoa desistiu. */
  async quantity(o: { title: string; message?: string; max: number | null; confirmLabel: string; icon?: IconName }) {
    const value = await show({
      title: o.title,
      message: o.message,
      icon: o.icon,
      quantity: { max: o.max },
      actions: [
        { label: 'Cancelar', value: 'cancel', variant: 'secondary' },
        { label: o.confirmLabel, value: 'confirm', variant: 'primary' },
      ],
    });
    return value === null || value === 'cancel' ? null : Number(value);
  },

  /** Pergunta de confirmação. Resolve true só se a pessoa tocar na ação de confirmar. */
  async confirm(o: {
    title: string;
    message?: string;
    content?: ReactNode;
    confirmLabel: string;
    cancelLabel?: string;
    icon?: IconName;
    /** Ação que apaga ou encerra algo: o ícone fica vermelho. */
    destructive?: boolean;
  }) {
    const value = await show({
      title: o.title,
      message: o.message,
      content: o.content,
      icon: o.icon,
      tone: o.destructive ? 'danger' : 'brand',
      actions: [
        { label: o.cancelLabel ?? 'Cancelar', value: 'cancel', variant: 'secondary' },
        { label: o.confirmLabel, value: 'confirm', variant: 'primary' },
      ],
    });
    return value === 'confirm';
  },
};
