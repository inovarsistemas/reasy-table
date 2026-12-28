import { fireEvent, render, screen } from '@testing-library/react-native';

import type { CatalogProduct } from '@/api/types';

import { Produto } from '.';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() } }));
jest.mock('react-native-keyboard-controller', () => jest.requireActual('react-native-keyboard-controller/jest'));
jest.mock('@/components/catalog-photo', () => ({ ProductPhoto: () => null }));

let mockCatalog: { data?: CatalogProduct | null; error?: unknown };
jest.mock('@/data/queries', () => ({
  useProductQuery: () => ({ isFetching: false, refetch: jest.fn(), ...mockCatalog }),
}));

const product = { id: 7, name: 'Burger', price: 30, groupName: 'Burgers' };
const press = (role: 'button' | 'radio' | 'checkbox', name: RegExp | string) =>
  fireEvent.press(screen.getByRole(role, { name }));

beforeEach(() => {
  mockCatalog = {
    data: {
      ...product,
      questions: [
        {
          id: 1, description: 'Ponto da carne', required: true, min: 1, max: 1,
          answers: [
            { id: 10, description: 'Ao ponto', price: 0, maxQuantity: 1 },
            { id: 11, description: 'Bem passada', price: 0, maxQuantity: 1 },
          ],
        },
        {
          id: 2, description: 'Adicionais', required: false, min: 0, max: 3,
          answers: [
            { id: 20, description: 'Bacon', price: 5, maxQuantity: 2 },
            { id: 21, description: 'Ovo', price: 3, maxQuantity: 1 },
          ],
        },
      ],
    },
  };
});

it('soma os adicionais e a quantidade no total', async () => {
  await render(<Produto product={product} />);
  await press('button', 'Aumentar Bacon');
  await press('checkbox', /^Ovo/);
  expect(screen.getByText('R$ 38,00')).toBeTruthy();
  await press('button', 'Aumentar quantidade');
  expect(screen.getByText('R$ 76,00')).toBeTruthy();
});

it('escolha única obrigatória troca de resposta e não fica vazia', async () => {
  await render(<Produto product={product} />);
  await press('radio', 'Ao ponto');
  await press('radio', 'Bem passada');
  await press('radio', 'Bem passada');
  expect(screen.getByRole('radio', { name: 'Ao ponto' })).not.toBeChecked();
  expect(screen.getByRole('radio', { name: 'Bem passada' })).toBeChecked();
});

it('respeita o limite da resposta e o da pergunta', async () => {
  await render(<Produto product={product} />);
  await press('button', 'Aumentar Bacon');
  await press('button', 'Aumentar Bacon');
  expect(screen.getByRole('button', { name: 'Aumentar Bacon' })).toBeDisabled();
  expect(screen.getByRole('checkbox', { name: /^Ovo/ })).not.toBeDisabled();
});

it('usa o preço atual do cardápio e avisa enquanto as opções carregam', async () => {
  mockCatalog = {};
  const view = await render(<Produto product={product} />);
  expect(screen.getByText('Carregando opções…')).toBeTruthy();
  mockCatalog = { data: { ...product, price: 32, questions: [] } };
  await view.rerender(<Produto product={product} />);
  expect(screen.getAllByText('R$ 32,00')).toHaveLength(2);
});
