import { current, dialog, settle } from './store';

/** Toca na ação de valor `value` do diálogo na tela (null = dispensar). */
function press(value: string | null) {
  const entry = current();
  if (!entry) throw new Error('nenhum diálogo aberto');
  settle(entry.id, value);
}

describe('dialog', () => {
  it('confirm resolve true só na ação de confirmar', async () => {
    const yes = dialog.confirm({ title: 'Sair?', confirmLabel: 'Sair' });
    expect(current()?.options.actions.map((a) => a.label)).toEqual(['Cancelar', 'Sair']);
    press('confirm');
    await expect(yes).resolves.toBe(true);

    const no = dialog.confirm({ title: 'Sair?', confirmLabel: 'Sair' });
    press('cancel');
    await expect(no).resolves.toBe(false);

    const dismissed = dialog.confirm({ title: 'Sair?', confirmLabel: 'Sair' });
    press(null);
    await expect(dismissed).resolves.toBe(false);
  });

  it('mostra um diálogo por vez, na ordem em que foram pedidos', async () => {
    const first = dialog.alert({ title: 'Primeiro' });
    const second = dialog.alert({ title: 'Segundo' });
    expect(current()?.options.title).toBe('Primeiro');
    press('OK');
    await first;
    expect(current()?.options.title).toBe('Segundo');
    press('OK');
    await second;
    expect(current()).toBeUndefined();
  });

  it('show devolve o value da ação, ou o label quando não há value', async () => {
    const p = dialog.show({ title: 'Imprimir?', actions: [{ label: 'Caixa' }, { label: 'Cozinha', value: 'k' }] });
    press('k');
    await expect(p).resolves.toBe('k');
  });

  it('ignora um toque atrasado num diálogo que já fechou', async () => {
    const p = dialog.alert({ title: 'Aviso' });
    const id = current()!.id;
    settle(id, 'OK');
    settle(id, 'OK');
    await expect(p).resolves.toBeUndefined();
    expect(current()).toBeUndefined();
  });
});
