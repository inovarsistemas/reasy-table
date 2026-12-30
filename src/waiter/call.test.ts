import { act, renderHook } from '@testing-library/react-native';

import { ApiError, NetworkError } from '@/api/errors';
import { current, settle } from '@/components/dialog/store';

import { useWaiterCall } from './call';

const mockCall = jest.fn();
jest.mock('@/api/pdv', () => ({ callWaiter: (...a: unknown[]) => mockCall(...a) }));
jest.mock('@/data/queries', () => ({ useAuthed: () => ({ run: (fn: (auth: object) => unknown) => fn({}) }) }));

let mockSettings: object | null;
const mockRefetch = jest.fn();
jest.mock('@/data/settings', () => ({ useDeviceSettingsQuery: () => ({ data: mockSettings, refetch: mockRefetch }) }));

const title = () => current()?.options.title;
const tap = (value: string | null) => act(async () => settle(current()!.id, value));
const hook = async () => (await renderHook(() => useWaiterCall())).result;

beforeEach(() => {
  mockCall.mockReset();
  mockRefetch.mockReset();
  mockSettings = null;
});

it('Reasy sem configurações: pergunta o motivo, chama com ele e confirma', async () => {
  mockCall.mockResolvedValue({});
  const result = await hook();
  await act(async () => void result.current.choose());
  expect(current()?.options.actions.map((a) => a.label)).toEqual([
    'Chamar o garçom', 'Pedir a conta', 'Limpar a mesa', 'Cancelar',
  ]);
  await tap('limpar_mesa');
  expect(mockCall.mock.calls).toEqual([[{}, { reason: 'limpar_mesa' }]]);
  expect(title()).toBe('A limpeza da mesa foi pedida');
  await tap('OK');
});

it('cancelar ou tocar fora não chama ninguém', async () => {
  const result = await hook();
  for (const value of ['cancel', null]) {
    await act(async () => void result.current.choose());
    await tap(value);
  }
  expect(mockCall).not.toHaveBeenCalled();
  expect(current()).toBeUndefined();
});

it('enquanto espera a resposta, outro toque não chama de novo', async () => {
  let answer = () => {};
  mockCall.mockReturnValue(new Promise<void>((resolve) => (answer = resolve)));
  const result = await hook();
  await act(async () => {
    void result.current.call('pedir_conta');
    void result.current.call('pedir_conta');
  });
  expect(result.current.calling).toBe(true);
  expect(mockCall).toHaveBeenCalledTimes(1);
  await act(async () => answer());
  expect(result.current.calling).toBe(false);
  await tap('OK');
});

it('sem resposta não reenvia sozinho: só se o cliente pedir', async () => {
  mockCall.mockRejectedValueOnce(new NetworkError('timeout')).mockResolvedValueOnce({});
  const result = await hook();
  await act(async () => void result.current.call('chamar_garcom'));
  expect(title()).toBe('Não deu para confirmar o chamado');
  expect(mockCall).toHaveBeenCalledTimes(1);
  await tap('confirm');
  expect(mockCall).toHaveBeenCalledTimes(2);
  expect(title()).toBe('O garçom foi chamado');
  await tap('OK');
});

it('recusado mostra o texto da tela, não o do PDV; revogado não mostra nada', async () => {
  mockCall.mockRejectedValueOnce(new ApiError(422, 'business', 'Food desativado.'));
  const result = await hook();
  await act(async () => void result.current.call('chamar_garcom'));
  expect(title()).toBe('Não foi possível chamar por aqui');
  await tap('OK');

  mockCall.mockRejectedValueOnce(new ApiError(401, 'device_invalid', 'Revogado.'));
  await act(async () => void result.current.call('chamar_garcom'));
  expect(current()).toBeUndefined();
  expect(result.current.calling).toBe(false);
});

it('com as opções do restaurante: pede a quantidade só de quem tem', async () => {
  mockSettings = {
    waiterOptions: [
      { id: 1, name: 'Guardanapo', hasQuantity: true, maxQuantity: 5 },
      { id: 2, name: 'Tirar uma dúvida', hasQuantity: false, maxQuantity: null },
    ],
  };
  mockCall.mockResolvedValue({});
  const result = await hook();
  await act(async () => void result.current.choose());
  expect(current()?.options.actions.map((a) => a.label)).toEqual([
    'Chamar o garçom', 'Pedir a conta', 'Guardanapo', 'Tirar uma dúvida', 'Cancelar',
  ]);
  await tap('opcao-1');
  expect(current()?.options.quantity).toEqual({ max: 5 });
  await tap('3');
  expect(mockCall).toHaveBeenLastCalledWith({}, { optionId: 1, quantity: 3 });
  await tap('OK');

  await act(async () => void result.current.choose());
  await tap('opcao-2');
  expect(mockCall).toHaveBeenLastCalledWith({}, { optionId: 2 });
  await tap('OK');

  await act(async () => void result.current.choose());
  await tap('opcao-1');
  await tap('cancel');
  expect(mockCall).toHaveBeenCalledTimes(2);

  mockCall.mockRejectedValueOnce(new ApiError(422, 'business', 'x'));
  await act(async () => void result.current.choose());
  await tap('opcao-2');
  expect(mockRefetch).toHaveBeenCalledTimes(1);
  expect(title()).toBe('Não foi possível chamar por aqui');
  await tap('OK');
});
