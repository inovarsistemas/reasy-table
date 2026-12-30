import { render, screen } from '@testing-library/react-native';

import { ProductCard } from './product-card';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));

const product = { id: 1, name: 'Burger', price: 30, groupName: 'Burgers' };

it('mostra a observação do cadastro quando o PDV manda, e nada no lugar quando não manda', async () => {
  const { rerender } = await render(<ProductCard product={{ ...product, observation: 'Pão e carne' }} />);
  expect(screen.getByText('Pão e carne')).toBeTruthy();
  await rerender(<ProductCard product={product} />);
  expect(screen.getByRole('button', { name: /^Burger, R\$\s30,00$/ })).toBeTruthy();
});
