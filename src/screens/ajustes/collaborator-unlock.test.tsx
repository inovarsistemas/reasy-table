import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ApiError } from '@/api/errors';

import { CollaboratorUnlock } from './collaborator-unlock';

const mockList = jest.fn();
const mockCheck = jest.fn();
jest.mock('@/api/session', () => ({
  ...jest.requireActual('@/api/session'),
  listCollaborators: (...a: unknown[]) => mockList(...a),
}));
jest.mock('@/support/password', () => ({ checkCollaboratorPassword: (...a: unknown[]) => mockCheck(...a) }));
jest.mock('react-native-keyboard-controller', () => jest.requireActual('react-native-keyboard-controller/jest'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const pairing = { deviceId: 'd1', deviceToken: 't' } as never;
const calls = { onUnlock: jest.fn(), onClose: jest.fn(), onUseSupport: jest.fn() };
let client: QueryClient;
const open = async () => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <CollaboratorUnlock pairing={pairing} {...calls} />
    </QueryClientProvider>,
  );
  await act(async () => void (await new Promise((r) => setTimeout(r, 0))));
};
const press = (name: RegExp | string) => fireEvent.press(screen.getByRole('button', { name }));
const support = () => screen.queryByRole('button', { name: 'Usar a senha da Inovar' });

beforeEach(() => {
  jest.clearAllMocks();
  mockList.mockReset().mockResolvedValue([{ id: 57, name: 'Carlos' }, { id: 58, name: 'Ana' }]);
  mockCheck.mockReset();
});
afterEach(() => client.clear());

it('escolhe o colaborador, erra e depois acerta a senha', async () => {
  await open();
  await press('Abrir ajustes');
  expect(screen.getByText('Escolha seu nome.')).toBeTruthy();
  await press(/^Colaborador/);
  await press('Ana');
  mockCheck.mockResolvedValueOnce({ ok: false, lockedUntil: 0 });
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'errada');
  await press('Abrir ajustes');
  expect(screen.getByText('Senha inválida')).toBeTruthy();
  expect(calls.onUnlock).not.toHaveBeenCalled();
  expect(support()).toBeNull();
  mockCheck.mockResolvedValueOnce({ ok: true, lockedUntil: 0 });
  await fireEvent.changeText(screen.getByLabelText('Senha'), 'certa');
  await press('Abrir ajustes');
  expect(mockCheck).toHaveBeenLastCalledWith(pairing, 58, 'certa');
  expect(calls.onUnlock).toHaveBeenCalledTimes(1);
});

it('sem a lista (Reasy fora ou sem liberar para o tablet), oferece a senha da Inovar', async () => {
  mockList.mockRejectedValue(new ApiError(401, 'device_invalid', 'Aparelho não autorizado.'));
  await open();
  expect(screen.getByText(/não liberou a lista/)).toBeTruthy();
  await press('Usar a senha da Inovar');
  expect(calls.onUseSupport).toHaveBeenCalledTimes(1);
  expect(calls.onUnlock).not.toHaveBeenCalled();
});
