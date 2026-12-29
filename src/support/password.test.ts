import { ApiError, NetworkError } from '@/api/errors';

import { isLocked, LOCK_MS, MAX_TRIES } from './gate';
import { checkCollaboratorPassword, checkSupportPassword } from './password';

const mockVerify = jest.fn();
const mockCreate = jest.fn();
const mockDelete = jest.fn(async (..._: unknown[]) => undefined);
jest.mock('@/api/session', () => ({
  createSession: (...a: unknown[]) => mockCreate(...a),
  deleteSession: (...a: unknown[]) => mockDelete(...a),
}));
jest.mock('../../modules/argon2', () => ({ verifyArgon2id: (...a: unknown[]) => mockVerify(...a) }));

it('confere com o hash do pareamento; no limite de erros trava, até para a senha certa, e depois volta', async () => {
  jest.useFakeTimers({ now: 1_000 });
  mockVerify.mockImplementation(async (_hash, password) => password === 'certa');
  for (let i = 1; i < MAX_TRIES; i++) expect((await checkSupportPassword('hash', 'x')).lockedUntil).toBe(0);
  // Acertar zera os erros.
  expect((await checkSupportPassword('hash', 'certa')).ok).toBe(true);
  expect(mockVerify).toHaveBeenLastCalledWith('hash', 'certa');
  let last;
  for (let i = 0; i < MAX_TRIES; i++) last = await checkSupportPassword('hash', 'x');
  expect(last).toEqual({ ok: false, lockedUntil: 1_000 + LOCK_MS });
  expect(isLocked({ misses: 0, lockedUntil: last!.lockedUntil }, 1_000)).toBe(true);
  const calls = mockVerify.mock.calls.length;
  expect((await checkSupportPassword('hash', 'certa')).ok).toBe(false);
  expect(mockVerify).toHaveBeenCalledTimes(calls);
  jest.setSystemTime(1_000 + LOCK_MS);
  expect((await checkSupportPassword('hash', 'certa')).ok).toBe(true);
});

it('colaborador: entra e sai do PDV; só senha errada conta como tentativa', async () => {
  const pairing = { host: 'pdv', port: 7710, deviceToken: 'aparelho' };
  const check = () => checkCollaboratorPassword(pairing, 57, 'x');
  mockCreate.mockResolvedValueOnce({ sessionToken: 'sessao' });
  expect(await check()).toEqual({ ok: true, lockedUntil: 0 });
  expect(mockCreate).toHaveBeenCalledWith({ host: 'pdv', port: 7710 }, 'aparelho', { collaboratorId: 57, password: 'x' });
  expect(mockDelete).toHaveBeenCalledWith({ host: 'pdv', port: 7710 }, 'sessao');
  mockCreate.mockRejectedValue(new NetworkError('timeout'));
  for (let i = 0; i <= MAX_TRIES; i++) await expect(check()).rejects.toBeInstanceOf(NetworkError);
  mockCreate.mockRejectedValue(new ApiError(401, 'invalid_password', ''));
  for (let i = 1; i < MAX_TRIES; i++) expect(await check()).toEqual({ ok: false, lockedUntil: 0 });
  expect((await check()).lockedUntil).toBeGreaterThan(0);
});
