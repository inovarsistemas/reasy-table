import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ApiError } from '@/api/errors';
import { current, settle } from '@/components/dialog/store';
import { closeOrder } from '@/components/order/drawer';

import { Garcom } from '.';

const mockCall = jest.fn();
jest.mock('@/api/pdv', () => ({ callWaiter: (...a: unknown[]) => mockCall(...a) }));
jest.mock('@/data/queries', () => ({ useAuthed: () => ({ run: (fn: (auth: object) => unknown) => fn({}) }) }));
jest.mock('@/data/settings', () => ({
  useDeviceSettingsQuery: () => ({
    refetch: jest.fn(),
    data: {
      waiterOptions: [
        { id: 1, name: 'Guardanapo', hasQuantity: true, maxQuantity: 3 },
        { id: 2, name: 'Tirar uma dúvida', hasQuantity: false, maxQuantity: null },
      ],
    },
  }),
}));
jest.mock('@/components/order/drawer', () => ({ closeOrder: jest.fn(), useOrderDrawerWidth: () => 1000 }));

const press = async (name: string) => act(async () => void fireEvent.press(screen.getByRole('button', { name })));
beforeEach(() => {
  jest.clearAllMocks();
  mockCall.mockReset().mockResolvedValue({});
});

it('chama com o motivo ou a opção, com a quantidade de quem tem, e fecha', async () => {
  await render(<Garcom />);
  await press('Chamar: Chamar o garçom');
  expect(mockCall).toHaveBeenLastCalledWith({}, { reason: 'chamar_garcom' });
  await press('Chamar: Tirar uma dúvida');
  expect(mockCall).toHaveBeenLastCalledWith({}, { optionId: 2 });
  await press('Aumentar Guardanapo');
  await press('Aumentar Guardanapo');
  expect(screen.getByRole('button', { name: 'Aumentar Guardanapo' })).toBeDisabled();
  await press('Pedir: Guardanapo');
  expect(mockCall).toHaveBeenLastCalledWith({}, { optionId: 1, quantity: 3 });
  expect(closeOrder).toHaveBeenCalledTimes(3);
});

it('enquanto espera, todos ficam desligados; recusado, o painel continua aberto', async () => {
  let fail = (_: Error) => {};
  mockCall.mockReturnValue(new Promise((_, reject) => (fail = reject)));
  await render(<Garcom />);
  await press('Pedir: Pedir a conta');
  expect(screen.getByRole('button', { name: 'Chamar: Tirar uma dúvida' })).toBeDisabled();
  await act(async () => fail(new ApiError(422, 'business', 'x')));
  await act(async () => settle(current()!.id, 'OK'));
  expect(screen.getByRole('button', { name: 'Pedir: Pedir a conta' })).toBeEnabled();
  expect(closeOrder).not.toHaveBeenCalled();
});

it('se o cliente fechou antes da resposta, não fecha a tela de trás', async () => {
  let answer = () => {};
  mockCall.mockReturnValue(new Promise<void>((resolve) => (answer = resolve)));
  await render(<Garcom />);
  await press('Chamar: Chamar o garçom');
  await screen.unmount();
  await act(async () => answer());
  expect(closeOrder).not.toHaveBeenCalled();
});
