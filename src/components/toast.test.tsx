import { act, render, screen } from '@testing-library/react-native';

import { toast, ToastHost } from './toast';

it('mostra o aviso e some sozinho; um novo recomeça a contagem', async () => {
  jest.useFakeTimers();
  const after = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));
  await render(<ToastHost />);
  await act(async () => toast.success('Primeiro'));
  expect(screen.getByText('Primeiro')).toBeTruthy();
  await after(3_000);
  await act(async () => toast.success('Segundo'));
  await after(3_000);
  expect(screen.queryByText('Primeiro')).toBeNull();
  expect(screen.getByText('Segundo')).toBeTruthy();
  await after(2_000);
  expect(screen.queryByText('Segundo')).toBeNull();
  jest.useRealTimers();
});
