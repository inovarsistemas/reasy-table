/** Chamar o garçom (POST /v1/device/waiter-call). */
import { useSyncExternalStore } from 'react';

import { ApiError, isRetryable } from '@/api/errors';
import { callWaiter } from '@/api/pdv';
import type { WaiterCall, WaiterCallReason, WaiterOption } from '@/api/types';
import { dialog } from '@/components/dialog';
import { toast } from '@/components/toast';
import { useAuthed } from '@/data/queries';
import { useDeviceSettingsQuery } from '@/data/settings';

export const REASONS: Record<WaiterCallReason, { label: string; done: string }> = {
  chamar_garcom: { label: 'Chamar o garçom', done: 'O garçom foi chamado' },
  pedir_conta: { label: 'Pedir a conta', done: 'A conta foi pedida' },
  limpar_mesa: { label: 'Limpar a mesa', done: 'A limpeza da mesa foi pedida' },
};
const FIXED: WaiterCallReason[] = ['chamar_garcom', 'pedir_conta'];

// Um chamado por vez no app todo: o botão do garçom e a conta chamam pela mesma rota, e cada chamada imprime.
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
  const settings = useDeviceSettingsQuery();
  const busy = useSyncExternalStore(subscribe, () => calling, () => calling);

  /** true: a equipe foi avisada. Quando não dá, o cliente já viu o porquê. */
  const send = async (body: WaiterCall, done: string): Promise<boolean> => {
    if (calling) return false;
    setCalling(true);
    try {
      await run((auth) => callWaiter(auth, body));
    } catch (e) {
      // Recusado: a opção pode ter mudado ou saído. O botão só volta com a lista nova.
      if (e instanceof ApiError && e.status === 422) await settings.refetch();
      setCalling(false);
      // Aparelho revogado: o app já foi para o pareamento.
      if (e instanceof ApiError && e.status === 401) return false;
      if (isRetryable(e)) {
        const again = await dialog.confirm({
          title: 'Não deu para confirmar o chamado',
          message: 'O restaurante não respondeu. Tente de novo ou fale com alguém da equipe.',
          icon: 'alerta',
          cancelLabel: 'Fechar',
          confirmLabel: 'Tentar de novo',
        });
        return again ? send(body, done) : false;
      }
      // O texto do PDV é para a equipe: a tela mostra o dela.
      await dialog.alert({
        title: 'Não foi possível chamar por aqui',
        message:
          'optionId' in body
            ? 'Esta opção pode ter mudado. Confira a lista de novo ou fale com alguém da equipe.'
            : 'Fale com alguém da equipe, por favor.',
        icon: 'alerta',
        tone: 'warning',
      });
      return false;
    }
    setCalling(false);
    toast.success(`${done}. Aguarde na mesa, por favor.`);
    return true;
  };

  return {
    calling: busy,
    // null: Reasy sem as opções do restaurante, que ainda conta com o "Limpar a mesa" do app.
    reasons: settings.data === null ? [...FIXED, 'limpar_mesa' as const] : FIXED,
    options: settings.data?.waiterOptions ?? [],
    call: (reason: WaiterCallReason) => send({ reason }, REASONS[reason].done),
    callOption: ({ id, name }: WaiterOption, quantity?: number) =>
      send({ optionId: id, ...(quantity && { quantity }) }, `A equipe foi avisada: ${name}${quantity ? ` (${quantity})` : ''}`),
  };
}
