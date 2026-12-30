/** Chamar o garçom (POST /v1/device/waiter-call). */
import { useSyncExternalStore } from 'react';

import { ApiError, isRetryable } from '@/api/errors';
import { callWaiter } from '@/api/pdv';
import type { WaiterCall, WaiterCallReason, WaiterOption } from '@/api/types';
import { dialog } from '@/components/dialog';
import { useAuthed } from '@/data/queries';
import { useDeviceSettingsQuery } from '@/data/settings';

const REASONS: Record<WaiterCallReason, { label: string; done: string }> = {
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

  const send = async (body: WaiterCall, done: { title: string; message: string }): Promise<void> => {
    if (calling) return;
    setCalling(true);
    try {
      await run((auth) => callWaiter(auth, body));
    } catch (e) {
      // Recusado: a opção pode ter mudado ou saído. O botão só volta com a lista nova.
      if (e instanceof ApiError && e.status === 422) await settings.refetch();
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
        return again ? send(body, done) : undefined;
      }
      // O texto do PDV é para a equipe: a tela mostra o dela.
      return dialog.alert({
        title: 'Não foi possível chamar por aqui',
        message:
          'optionId' in body
            ? 'Esta opção pode ter mudado. Toque em Garçom de novo ou fale com alguém da equipe.'
            : 'Fale com alguém da equipe, por favor.',
        icon: 'alerta',
        tone: 'warning',
      });
    }
    setCalling(false);
    await dialog.alert({ ...done, icon: 'confirmar', tone: 'success' });
  };

  const call = (reason: WaiterCallReason) =>
    send({ reason }, { title: REASONS[reason].done, message: 'A equipe já foi avisada. Aguarde na mesa, por favor.' });

  const callOption = async ({ id, name, hasQuantity, maxQuantity }: WaiterOption) => {
    const quantity = hasQuantity
      ? await dialog.quantity({
          title: name,
          message: maxQuantity ? `Quantos? Até ${maxQuantity}.` : 'Quantos?',
          max: maxQuantity,
          confirmLabel: 'Pedir',
          icon: 'notificacao',
        })
      : undefined;
    if (quantity === null) return;
    await send(
      { optionId: id, ...(quantity && { quantity }) },
      { title: 'A equipe foi avisada', message: `${name}${quantity ? `: ${quantity}` : ''}. Aguarde na mesa, por favor.` },
    );
  };

  /** Mostra os dois motivos fixos e as opções do restaurante, e chama com o que o cliente escolher. */
  const choose = async () => {
    // null: Reasy sem as opções do restaurante, que ainda conta com o "Limpar a mesa" do app.
    const reasons = settings.data === null ? [...FIXED, 'limpar_mesa' as const] : FIXED;
    const options = settings.data?.waiterOptions ?? [];
    const value = await dialog.show({
      title: 'Do que você precisa?',
      message: 'Avisamos a equipe, e alguém vem até a sua mesa.',
      icon: 'notificacao',
      actions: [
        ...reasons.map((r) => ({ value: r, label: REASONS[r].label })),
        ...options.map((o) => ({ value: `opcao-${o.id}`, label: o.name })),
        { value: 'cancel', label: 'Cancelar', variant: 'ghost' as const },
      ],
    });
    const reason = reasons.find((r) => r === value);
    if (reason) return call(reason);
    const option = options.find((o) => `opcao-${o.id}` === value);
    if (option) await callOption(option);
  };

  return { calling: busy, call, choose };
}
