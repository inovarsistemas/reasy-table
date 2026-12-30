import { request } from './client';
import { ApiError, NetworkError } from './errors';
import { getDevice, getDeviceOrder, getGroupImage, getProductImage, launchOrder, putDeviceTable } from './pdv';
import type { LaunchRequest, LaunchResponse } from './types';

jest.mock('./client', () => ({ ...jest.requireActual('./client'), request: jest.fn() }));
const mockRequest = request as jest.MockedFunction<typeof request>;

const auth = { address: { host: '192.168.1.10', port: 7710 }, token: 'sessao' };
const body: LaunchRequest = { items: [{ productId: 877, quantity: 2 }] };
const ok = { notLaunched: [] } as unknown as LaunchResponse;
const noSleep = () => Promise.resolve();

beforeEach(() => mockRequest.mockReset());

describe('launchOrder', () => {
  it('reenvia com a mesma Idempotency-Key no timeout e no 503', async () => {
    mockRequest
      .mockRejectedValueOnce(new NetworkError('timeout'))
      .mockRejectedValueOnce(new ApiError(503, 'unavailable', 'Reasy ocupado'))
      .mockResolvedValueOnce(ok);

    await expect(launchOrder(auth, body, 'chave-1', { sleep: noSleep })).resolves.toBe(ok);

    expect(mockRequest).toHaveBeenCalledTimes(3);
    for (const call of mockRequest.mock.calls) {
      expect(call[2]?.headers).toEqual({ 'Idempotency-Key': 'chave-1' });
      expect(call[2]?.timeoutMs).toBe(35_000);
    }
  });

  it('não reenvia erro 4xx', async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(422, 'business', 'Pedido finalizado'));
    await expect(launchOrder(auth, body, 'k', { sleep: noSleep })).rejects.toThrow('Pedido finalizado');
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  it('desiste depois das esperas configuradas', async () => {
    mockRequest.mockRejectedValue(new NetworkError('network'));
    const sleeps: number[] = [];
    const sleep = (ms: number) => {
      sleeps.push(ms);
      return Promise.resolve();
    };
    await expect(launchOrder(auth, body, 'k', { sleep })).rejects.toBeInstanceOf(NetworkError);
    expect(sleeps).toEqual([1_000, 2_000, 4_000, 8_000]);
    expect(mockRequest).toHaveBeenCalledTimes(5);
  });
});

describe('getProductImage', () => {
  it('devolve a foto como veio', async () => {
    const img = { productId: 7, status: 'ready', mimeType: 'image/png', base64: 'iVBOR' } as const;
    mockRequest.mockResolvedValueOnce(img);
    await expect(getProductImage(auth, 7)).resolves.toBe(img);
    expect(mockRequest.mock.calls[0][1]).toBe('/catalog/products/7/image');
  });

  it('trata 404 (Reasy sem a rota ou produto inativo) como sem foto', async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(404, 'not_found', 'Não encontrado'));
    await expect(getProductImage(auth, 7)).resolves.toEqual({ productId: 7, status: 'none', mimeType: null, base64: null });
  });

  it('repassa 503 para tentar de novo depois', async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(503, 'unavailable', 'Reasy ocupado'));
    await expect(getProductImage(auth, 7)).rejects.toThrow('Reasy ocupado');
  });
});

describe('getGroupImage', () => {
  it('pede a foto pelo imageGroupId', async () => {
    const img = { groupId: 20, status: 'ready', mimeType: 'image/gif', base64: 'R0lG' } as const;
    mockRequest.mockResolvedValueOnce(img);
    await expect(getGroupImage(auth, 20)).resolves.toBe(img);
    expect(mockRequest).toHaveBeenLastCalledWith(auth.address, '/catalog/groups/20/image', { token: 'sessao' });
  });

  it('Reasy ainda sem a rota (404) vira "sem foto"', async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(404, 'not_found', 'Não encontrado'));
    await expect(getGroupImage(auth, 20)).resolves.toEqual({ groupId: 20, status: 'none', mimeType: null, base64: null });
  });
});

describe('rotas do aparelho', () => {
  it('o lançamento não leva mesa nem tipo: vai para a mesa do aparelho', async () => {
    mockRequest.mockResolvedValueOnce(ok);
    await launchOrder(auth, body, 'k');
    expect(mockRequest).toHaveBeenCalledWith(auth.address, '/device/order/launch', expect.objectContaining({ body }));
  });

  it('consulta a comanda e recusa a resposta de outro pedido', async () => {
    const answer = (type: string, number: number) => ({ tableNumber: 5, order: { type, number } });
    mockRequest.mockResolvedValueOnce(answer('comanda', 12));
    await expect(getDeviceOrder(auth, 12)).resolves.toEqual(answer('comanda', 12));
    expect(mockRequest).toHaveBeenCalledWith(auth.address, '/device/order', { token: auth.token, query: { comandaNumber: 12 } });
    for (const wrong of [answer('mesa', 5), answer('comanda', 13)]) {
      mockRequest.mockResolvedValueOnce(wrong);
      await expect(getDeviceOrder(auth, 12)).rejects.toThrow('comanda pedida');
    }
    mockRequest.mockResolvedValueOnce({ tableNumber: 5, order: null });
    await expect(getDeviceOrder(auth, 12)).resolves.toEqual({ tableNumber: 5, order: null });
  });

  it('Reasy ainda sem a rota do aparelho (404) não é erro', async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(404, 'not_found', 'Rota não encontrada.'));
    await expect(getDevice(auth)).resolves.toBeNull();
    mockRequest.mockRejectedValueOnce(new ApiError(503, 'unavailable', ''));
    await expect(getDevice(auth)).rejects.toBeInstanceOf(ApiError);
  });

  it('troca a mesa com PUT', async () => {
    mockRequest.mockResolvedValueOnce({ tableNumber: 8 });
    await expect(putDeviceTable(auth, 8)).resolves.toEqual({ tableNumber: 8 });
    expect(mockRequest).toHaveBeenCalledWith(auth.address, '/device/table', {
      method: 'PUT',
      token: auth.token,
      body: { tableNumber: 8 },
    });
  });
});
