import { lucideNodes } from '@/components/lucide';

import { buildMenu, categoryOf } from './menu';

jest.mock('./queries', () => ({}));
jest.mock('./settings', () => ({}));

const groups = ['Lanches', 'Refrigerantes', 'Novo'].map((name) => ({ name, count: 1 }));
const categories = [
  { id: 2, isDefault: false, name: 'Bebidas', icon: 'cup-soda', groups: ['Saiu', 'Refrigerantes'] },
  { id: null, isDefault: true, name: 'Cardápio', icon: 'utensils', groups: ['Lanches'] },
  { id: 3, isDefault: false, name: 'Vazia', icon: 'x', groups: ['Saiu'] },
];

it('mantém a ordem, esconde a vazia e põe na padrão o grupo sem categoria', () => {
  const menu = buildMenu(categories, groups);
  expect(menu.map((c) => [c.name, c.entry, c.groups.map((g) => g.name)])).toEqual([
    ['Bebidas', 'Refrigerantes', ['Refrigerantes']],
    ['Cardápio', '', ['Lanches', 'Novo']],
  ]);
  expect(categoryOf(menu, 'Refrigerantes')?.name).toBe('Bebidas');
  for (const g of ['', 'top', 'promo', 'Lanches', 'inexistente']) expect(categoryOf(menu, g)?.name).toBe('Cardápio');
});

it('sem categorias não monta menu', () => {
  expect(buildMenu([], groups)).toEqual([]);
  expect(categoryOf([], 'Lanches')).toBeUndefined();
});

it('ícone desconhecido vira utensils', () => {
  expect(lucideNodes('cup-soda')).not.toEqual(lucideNodes('utensils'));
  for (const name of ['nao-existe', 'constructor', '']) expect(lucideNodes(name)).toEqual(lucideNodes('utensils'));
});
