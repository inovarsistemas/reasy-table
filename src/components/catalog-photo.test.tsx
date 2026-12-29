import { render } from '@testing-library/react-native';

import type { CatalogPhoto } from '@/data/catalog-images';

import { ProductPhoto } from './catalog-photo';

const mockMounted = jest.fn();
jest.mock('expo-image', () => ({
  Image: function MockImage() {
    jest.requireActual<typeof import('react')>('react').useEffect(() => {
      mockMounted();
    }, []);
    return null;
  },
}));
let mockPhoto: CatalogPhoto;
jest.mock('@/data/catalog-images', () => ({ useCatalogPhoto: () => ({ data: mockPhoto }) }));

// Reaproveitar a view do ícone abre a foto no tamanho dele, e ela aparece borrada.
test('a foto que chega depois não reaproveita a view do ícone', async () => {
  mockPhoto = { status: 'pending' };
  const { rerender } = await render(<ProductPhoto productId={1} iconSize={28} />);
  expect(mockMounted).toHaveBeenCalledTimes(1);

  mockPhoto = { status: 'ready', uri: 'file:///foto.jpg' };
  await rerender(<ProductPhoto productId={1} iconSize={28} style={{ width: 84 }} />);
  expect(mockMounted).toHaveBeenCalledTimes(2);
});
