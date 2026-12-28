import { renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { useKioskLock } from './use-kiosk-lock';

const mockLock = jest.fn(async () => true);
let mockHash: string | null = null;
jest.mock('../../modules/kiosk', () => ({ lockKiosk: () => mockLock() }));
jest.mock('@/connection/connection-provider', () => ({ useConnection: () => ({ supportHash: mockHash }) }));

let change: (s: string) => void = () => {};
beforeEach(() => {
  mockLock.mockClear();
  AppState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, fn) => {
    change = fn as typeof change;
    return { remove: jest.fn() } as never;
  });
});

it('nunca pareado: não trava, porque ninguém teria a senha para sair', async () => {
  mockHash = null;
  await renderHook(() => useKioskLock());
  expect(mockLock).not.toHaveBeenCalled();
});

it('trava ao abrir e de novo quando o app volta para a frente', async () => {
  mockHash = '$argon2id$';
  await renderHook(() => useKioskLock());
  expect(mockLock).toHaveBeenCalledTimes(1);
  change('background');
  expect(mockLock).toHaveBeenCalledTimes(1);
  change('active');
  expect(mockLock).toHaveBeenCalledTimes(2);
});
