import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';

import { openProduct } from '@/screens/produto/open';

import { Inicio } from '.';
import { Banners, ROTATE_MS } from './banners';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() }, usePathname: () => '/inicio' }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('@/components/order/top-bar', () => ({ TopBar: () => null }));
jest.mock('@/screens/produto/open', () => ({ openProduct: jest.fn() }));
const mockFind = jest.fn(async (id: number) => ({ id, name: 'Burger' }));
jest.mock('@/data/queries', () => ({ useFindProduct: () => mockFind, useMenuOnly: () => false }));
const mockImage = jest.fn((_id: unknown): object => ({ data: { status: 'none' } }));
let mockSettings: object = {};
jest.mock('@/data/settings', () => ({ useDeviceImage: (id: unknown) => mockImage(id), useDeviceSettingsQuery: () => mockSettings }));

const layout = () => fireEvent(screen.getByTestId('banners'), 'layout', { nativeEvent: { layout: { width: 1000, height: 700 } } });
const plain = (id: number) => ({ id, description: `Banner ${id}`, imageId: id, target: null });

it('banner abre o produto ou o grupo; sem destino ou indisponível não abre nada', async () => {
  const onGroup = jest.fn();
  await render(
    <Banners
      onGroup={onGroup}
      banners={[
        { id: 1, description: 'Produto', imageId: 'a', target: { type: 'product', productId: 7, available: true } },
        { id: 2, description: 'Grupo', imageId: 'b', target: { type: 'group', groupName: 'Vinhos', available: true } },
        { id: 3, description: 'Solto', imageId: 'c', target: null },
        { id: 4, description: 'Saiu', imageId: 'd', target: { type: 'product', productId: 9, available: false } },
      ]}
    />,
  );
  await layout();
  expect(screen.getAllByRole('button')).toHaveLength(2);
  await act(async () => void fireEvent.press(screen.getByRole('button', { name: 'Produto' })));
  expect(openProduct).toHaveBeenCalledWith({ id: 7, name: 'Burger' });
  await fireEvent.press(screen.getByRole('button', { name: 'Grupo' }));
  expect(onGroup).toHaveBeenCalledWith('Vinhos');
  expect(screen.getByText('Produto indisponível')).toBeTruthy();
  expect(mockImage).not.toHaveBeenCalledWith('d');
});

it('o texto do banner só aparece com a imagem na tela', async () => {
  mockImage.mockImplementation((id) => ({ data: id === 1 ? { status: 'ready', uri: 'file:///b.png' } : { status: 'none' } }));
  const gone = { ...plain(3), target: { type: 'product' as const, productId: 9, available: false } };
  await render(<Banners banners={[plain(1), plain(2), gone]} onGroup={jest.fn()} />);
  await layout();
  expect(screen.queryByText(/^Banner/)).toBeNull();
  await fireEvent(screen.getByTestId('banner-imagem-1'), 'load', { nativeEvent: {} });
  expect(screen.getAllByText(/^Banner/)).toHaveLength(1);
  expect(screen.getByText('Banner 1')).toBeTruthy();
});

it('os banners ocupam o espaço todo e passam sozinhos, voltando ao primeiro', async () => {
  jest.useFakeTimers();
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
  await render(<Banners banners={[plain(1), plain(2)]} onGroup={jest.fn()} />);
  await layout();
  expect(screen.getByRole('image', { name: 'Banner 1' })).toHaveStyle({ width: 1000, height: 700 });
  await act(async () => void jest.advanceTimersByTime(ROTATE_MS));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 1000, animated: true });
  const pages = screen.getByTestId('banners-paginas');
  await fireEvent.scroll(pages, { nativeEvent: { contentOffset: { x: 1000, y: 0 } } });
  // Com o dedo na tela não passa.
  await fireEvent(pages, 'scrollBeginDrag');
  await act(async () => void jest.advanceTimersByTime(ROTATE_MS * 2));
  expect(scrollTo).toHaveBeenCalledTimes(1);
  await fireEvent(pages, 'scrollEndDrag');
  await act(async () => void jest.advanceTimersByTime(ROTATE_MS));
  expect(scrollTo).toHaveBeenLastCalledWith({ x: 0, animated: true });
  jest.useRealTimers();
});

it('sem banners convida para o cardápio; enquanto não sabe, espera', async () => {
  const { rerender } = await render(<Inicio />);
  expect(screen.queryByRole('button', { name: 'Ver cardápio' })).toBeNull();
  mockSettings = { data: { logoImageId: null, wifi: null, openingHours: [], banners: [], waiterOptions: [], categories: [] } };
  await rerender(<Inicio />);
  await fireEvent.press(screen.getByRole('button', { name: 'Ver cardápio' }));
  expect(router.navigate).toHaveBeenCalledWith({ pathname: '/cardapio', params: { grupo: '' } });
});
