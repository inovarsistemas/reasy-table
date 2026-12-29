import { render, screen } from '@testing-library/react-native';

import { LineCard } from './line-card';

jest.mock('expo-sqlite/kv-store', () => ({ Storage: { getItemSync: () => null, setItemSync: () => undefined } }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));
jest.mock('@/data/queries', () => ({
  useProductQuery: () => ({ data: { id: 7, name: 'Burger', price: 30, groupName: 'Burgers', observation: 'Pão e carne' } }),
}));

it('mostra a observação do cadastro e a que o cliente escreveu', async () => {
  const line = { id: 'a', productId: 7, name: 'Burger', groupName: 'Burgers', price: 30, qty: 1, note: 'sem gelo', answers: [], asks: false };
  await render(<LineCard line={line} locked={false} />);
  expect(screen.getByText('Pão e carne')).toBeTruthy();
  expect(screen.getByText(/sem gelo/)).toBeTruthy();
});
