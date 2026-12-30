import { act, renderHook } from '@testing-library/react-native';

import { ApiError, NetworkError } from '@/api/errors';
import { current, settle } from '@/components/dialog/store';
import { toast } from '@/components/toast';

import { useWaiterCall } from './call';

const mockCall = jest.fn();
jest.mock('@/api/pdv', () => ({ callWaiter: (...a: unknown[]) => mockCall(...a) }));
jest.mock('@/data/queries', () => ({ useAuthed: () => ({ run: (fn: (auth: object) => unknown) => fn({}) }) }));
jest.mock('@/components/toast', () => ({ toast: { success: jest.fn() } }));

let mockSettings: object | null;
const mockRefetch = jest.fn();
jest.mock('@/data/settings', () => ({ useDeviceSettingsQuery: () => ({ data: mockSettings, refetch: mockRefetch }) }));

const title = () => current()?.options.title;
const tap = (value: string | null) => act(async () => settle(current()!.id, value));
const hook = async () => (await renderHook(() => useWaiterCall())).result;

beforeEach(() => {
  jest.clearAllMocks();
  mockCall.mockReset();
  mockSettings = null;
});

it('"Limpar a mesa" só aparece no Reasy sem as opções do restaurante', async () => {
  expect((await hook()).current.reasons).toEqual(['chamar_garcom', 'pedir_conta', 'limpar_mesa']);
  mockSettings = { waiterOptions: [] };
  expect((await hook()).current.reasons).toEqual(['chamar_garcom', 'pedir_conta']);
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
  expect(mockCall.mock.calls).toEqual([[{}, { reason: 'pedir_conta' }]]);
  await act(async () => answer());
  expect(result.current.calling).toBe(false);
  expect(toast.success).toHaveBeenCalledWith('A conta foi pedida. Aguarde na mesa, por favor.');
});

it('sem resposta não reenvia sozinho: só se o cliente pedir', async () => {
  mockCall.mockRejectedValueOnce(new NetworkError('timeout')).mockResolvedValueOnce({});
  const result = await hook();
  let sent: Promise<boolean>;
  await act(async () => void (sent = result.current.call('chamar_garcom')));
  expect(title()).toBe('Não deu para confirmar o chamado');
  expect(mockCall).toHaveBeenCalledTimes(1);
  await tap('confirm');
  expect(mockCall).toHaveBeenCalledTimes(2);
  expect(await sent!).toBe(true);
});

it('recusado mostra o texto da tela, não o do PDV, e busca as opções de novo; revogado não mostra nada', async () => {
  mockCall.mockRejectedValueOnce(new ApiError(422, 'business', 'Food desativado.'));
  const result = await hook();
  let sent: Promise<boolean>;
  await act(async () => void (sent = result.current.call('chamar_garcom')));
  expect(title()).toBe('Não foi possível chamar por aqui');
  expect(mockRefetch).toHaveBeenCalledTimes(1);
  await tap('OK');
  expect(await sent!).toBe(false);

  mockCall.mockRejectedValueOnce(new ApiError(401, 'device_invalid', 'Revogado.'));
  await act(async () => void result.current.call('chamar_garcom'));
  expect(current()).toBeUndefined();
  expect(result.current.calling).toBe(false);
  expect(toast.success).not.toHaveBeenCalled();
});
