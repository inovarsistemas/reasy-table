import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ScrollView } from 'react-native';

import { openProduct } from '@/screens/produto/open';

import { Inicio } from '.';
import { Banners, ROTATE_MS } from './banners';
import { restaurantInfo } from './info';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() }, usePathname: () => '/inicio' }));
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);
jest.mock('@/components/order/top-bar', () => ({ TopBar: () => null }));
jest.mock('@/connection/connection-provider', () => ({ useConnection: () => ({ storeName: 'Casa' }) }));
jest.mock('@/screens/produto/open', () => ({ openProduct: jest.fn() }));
const mockFind = jest.fn(async (id: number) => ({ id, name: 'Burger' }));
jest.mock('@/data/queries', () => ({ useFindProduct: () => mockFind, useMenuOnly: () => false }));
const mockImage = jest.fn((_id: unknown) => ({ data: { status: 'none' } }));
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

it('Wi-Fi e horário: mostra só o que foi cadastrado', () => {
  const base = { logoImageId: null, wifi: null, openingHours: [], banners: [], waiterOptions: [], categories: [] };
  expect(restaurantInfo(base)).toBeNull();
  expect(restaurantInfo({ ...base, wifi: { name: 'Salão', password: null } })).toMatchObject({
    title: 'Wi-Fi',
    message: 'Rede: Salão\nRede sem senha',
  });
  const openingHours = [
    { weekday: 0, startTime: '12:00', endTime: '16:00' },
    { weekday: 5, startTime: '18:00', endTime: '02:00' },
    { weekday: 5, startTime: '11:00', endTime: '15:00' },
  ];
  expect(restaurantInfo({ ...base, openingHours })?.message).toBe(
    'Horário de atendimento\nSexta: 11:00 às 15:00 e 18:00 às 02:00\nDomingo: 12:00 às 16:00',
  );
});
