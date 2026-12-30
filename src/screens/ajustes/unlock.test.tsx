import { fireEvent, render, screen } from '@testing-library/react-native';

import { ApiError } from '@/api/errors';

import { Unlock } from './unlock';

const mockCheck = jest.fn();
jest.mock('@/support/password', () => ({ checkPassword: (...a: unknown[]) => mockCheck(...a) }));
let mockStatus = 'online';
const mockPairing = { deviceToken: 't' };
jest.mock('@/connection/connection-provider', () => ({
  useConnection: () => ({ pairing: mockPairing, status: mockStatus, supportHash: 'hash' }),
}));
jest.mock('react-native-keyboard-controller', () => jest.requireActual('react-native-keyboard-controller/jest'));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

const onUnlock = jest.fn();
const enter = async (label: string, password: string) => {
  await fireEvent.changeText(screen.getByLabelText(label), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir ajustes' }));
};
beforeEach(() => {
  mockStatus = 'online';
  onUnlock.mockClear();
});

it('pede só a senha de colaborador; errada avisa, certa abre', async () => {
  await render(<Unlock onUnlock={onUnlock} onClose={jest.fn()} />);
  mockCheck.mockResolvedValueOnce({ ok: false, lockedUntil: 0 });
  await enter('Senha de colaborador', 'errada');
  expect(screen.getByText('Senha inválida')).toBeTruthy();
  expect(onUnlock).not.toHaveBeenCalled();
  mockCheck.mockResolvedValueOnce({ ok: true, lockedUntil: 0 });
  await enter('Senha de colaborador', 'certa');
  expect(mockCheck).toHaveBeenLastCalledWith(mockPairing, 'hash', 'certa');
  expect(onUnlock).toHaveBeenCalledTimes(1);
});

it('diz o motivo quando o Reasy não confere, e sem conexão pede a da Inovar direto', async () => {
  const { rerender } = await render(<Unlock onUnlock={onUnlock} onClose={jest.fn()} />);
  mockCheck.mockResolvedValueOnce({ ok: false, lockedUntil: 0, pdvError: new ApiError(422, 'business', 'Sem login.') });
  await enter('Senha de colaborador', 'x');
  expect(screen.getByText(/Sem login\. Por enquanto, use a senha da Inovar/)).toBeTruthy();
  mockStatus = 'offline';
  await rerender(<Unlock onUnlock={onUnlock} onClose={jest.fn()} />);
  mockCheck.mockResolvedValueOnce({ ok: true, lockedUntil: 0 });
  await enter('Senha da Inovar', 'y');
  expect(mockCheck).toHaveBeenLastCalledWith(null, 'hash', 'y');
});
