import { fireEvent, render, screen } from '@testing-library/react-native';

import { cart } from '@/cart/store';

import { setOrderCollapsed } from './collapsed';
import { OrderPanel } from './panel';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));

const item = { productId: 7, name: 'Burger', groupName: 'Burgers', price: 30, qty: 2, note: '', answers: [], asks: false };

beforeEach(() => {
  cart.clear();
  setOrderCollapsed(false);
});

test('recolhe numa faixa com quantidade e total, e abre de novo', async () => {
  cart.saveLine(item);
  await render(<OrderPanel />);
  await fireEvent.press(screen.getByRole('button', { name: 'Recolher meu pedido' }));
  expect(screen.queryByText('Revisar e pedir')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /^Abrir meu pedido, 2 itens, R\$\s60,00$/ }));
  expect(screen.getByText('Revisar e pedir')).toBeTruthy();
});

test('com envio a confirmar fica aberto e não recolhe', async () => {
  cart.saveLine(item);
  setOrderCollapsed(true);
  cart.startSend(null);
  await render(<OrderPanel />);
  expect(screen.getByText('Confirmar envio')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Recolher meu pedido' })).toBeNull();
});
