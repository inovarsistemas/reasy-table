import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Text } from 'react-native';

import { OrderDrawer } from './drawer';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
  usePathname: () => '/revisar',
  useFocusEffect: (f: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(f, [f]),
}));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

const wait = () => act(async () => jest.advanceTimersByTime(1000));
const tapOutside = () => fireEvent.press(screen.getByTestId('order-scrim', { includeHiddenElements: true }));

it('tocar fora fecha uma vez só, depois da animação', async () => {
  await render(<OrderDrawer><Text>itens</Text></OrderDrawer>);
  await wait();
  await tapOutside();
  await tapOutside();
  expect(router.back).not.toHaveBeenCalled();
  await wait();
  expect(router.back).toHaveBeenCalledTimes(1);
});

it('se a tela some durante a saída, não volta outra vez', async () => {
  const { unmount } = await render(<OrderDrawer><Text>itens</Text></OrderDrawer>);
  await wait();
  await tapOutside();
  await unmount();
  await wait();
  expect(router.back).not.toHaveBeenCalled();
});
