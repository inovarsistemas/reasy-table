import { request } from './client';
import { ApiError, NetworkError } from './errors';
import { getGroupImage, getProductImage, launchOrder, requestBill } from './pdv';
import type { LaunchRequest, LaunchResponse } from './types';

jest.mock('./client', () => ({ ...jest.requireActual('./client'), request: jest.fn() }));
const mockRequest = request as jest.MockedFunction<typeof request>;

const auth = { address: { host: '192.168.1.10', port: 7710 }, token: 'sessao' };
const body: LaunchRequest = { type: 'mesa', number: 12, items: [{ productId: 877, quantity: 2 }] };
const ok = { launchedItemUuids: ['a'], production: { status: 'printed', warnings: [] } } as unknown as LaunchResponse;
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

describe('requestBill', () => {
  it('pede a conferência sem corpo e com tempo para a impressora', async () => {
    const res = { order: { uuid: 'abc', status: 'conta' }, print: { status: 'printed', message: null } };
    mockRequest.mockResolvedValueOnce(res);
    await expect(requestBill(auth, 'abc')).resolves.toBe(res);
    expect(mockRequest).toHaveBeenLastCalledWith(auth.address, '/orders/abc/bill', {
      method: 'POST',
      token: 'sessao',
      timeoutMs: 35_000,
    });
  });

  it('não reenvia sozinho quando o PDV não responde (cada chamada imprime uma via)', async () => {
    mockRequest.mockClear();
    mockRequest.mockRejectedValueOnce(new NetworkError('timeout'));
    await expect(requestBill(auth, 'abc')).rejects.toThrow('demorou');
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });
});
