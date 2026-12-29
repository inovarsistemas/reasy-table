/** Chamar o garçom (POST /v1/device/waiter-call). */
import { useSyncExternalStore } from 'react';

import { ApiError, isRetryable } from '@/api/errors';
import { callWaiter } from '@/api/pdv';
import type { WaiterCallReason } from '@/api/types';
import { dialog } from '@/components/dialog';
import { useAuthed } from '@/data/queries';

const REASONS: { value: WaiterCallReason; label: string; done: string }[] = [
  { value: 'chamar_garcom', label: 'Chamar o garçom', done: 'O garçom foi chamado' },
  { value: 'pedir_conta', label: 'Pedir a conta', done: 'A conta foi pedida' },
  { value: 'limpar_mesa', label: 'Limpar a mesa', done: 'A limpeza da mesa foi pedida' },
];

// Um chamado por vez no app todo: o menu lateral e a tela Conta chamam pela mesma rota, e cada chamada imprime.
let calling = false;
const listeners = new Set<() => void>();
const setCalling = (next: boolean) => {
  calling = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useWaiterCall() {
  const { run } = useAuthed();
  const busy = useSyncExternalStore(subscribe, () => calling, () => calling);

  const call = async (reason: WaiterCallReason): Promise<void> => {
    if (calling) return;
    setCalling(true);
    try {
      await run((auth) => callWaiter(auth, reason));
    } catch (e) {
      setCalling(false);
      // Aparelho revogado: o app já foi para o pareamento.
      if (e instanceof ApiError && e.status === 401) return;
      if (isRetryable(e)) {
        const again = await dialog.confirm({
          title: 'Não deu para confirmar o chamado',
          message: 'O restaurante não respondeu. Tente de novo ou fale com alguém da equipe.',
          icon: 'alerta',
          cancelLabel: 'Fechar',
          confirmLabel: 'Tentar de novo',
        });
        return again ? call(reason) : undefined;
      }
      // O texto do PDV é para a equipe: a tela mostra o dela.
      return dialog.alert({
        title: 'Não foi possível chamar por aqui',
        message: 'Fale com alguém da equipe, por favor.',
        icon: 'alerta',
        tone: 'warning',
      });
    }
    setCalling(false);
    await dialog.alert({
      title: REASONS.find((r) => r.value === reason)!.done,
      message: 'A equipe já foi avisada. Aguarde na mesa, por favor.',
      icon: 'confirmar',
      tone: 'success',
    });
  };

  /** Pergunta o motivo e chama. */
  const choose = async () => {
    const value = await dialog.show({
      title: 'Do que você precisa?',
      message: 'Avisamos a equipe, e alguém vem até a sua mesa.',
      icon: 'notificacao',
      actions: [
        ...REASONS.map(({ value: v, label }) => ({ value: v, label })),
        { value: 'cancel', label: 'Cancelar', variant: 'ghost' as const },
      ],
    });
    const reason = REASONS.find((r) => r.value === value);
    if (reason) await call(reason.value);
  };

  return { calling: busy, call, choose };
}
