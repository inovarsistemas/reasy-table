import { loadPairing } from './credentials';

const mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => mockStore[k] ?? null,
  deleteItemAsync: async (k: string) => void delete mockStore[k],
}));

const old = { host: 'h', port: 1, deviceToken: 't', deviceId: 'd', centralId: 'c', centralPublicKey: 'k' };

it('pareamento da versão com colaborador não vale mais, e o que sobrou dela é apagado', async () => {
  Object.assign(mockStore, { 'pdv.pairing': JSON.stringify(old), 'pdv.session': '{}', 'tablet.table': '{}' });
  expect(await loadPairing()).toBeNull();
  expect(mockStore).toEqual({});
});

it('lê o pareamento de tablet', async () => {
  const pairing = { ...old, tableNumber: 5, supportPasswordHash: '$argon2id$' };
  mockStore['pdv.pairing'] = JSON.stringify(pairing);
  expect(await loadPairing()).toEqual(pairing);
});
