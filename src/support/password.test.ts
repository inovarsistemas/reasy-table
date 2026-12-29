import { ApiError, NetworkError } from '@/api/errors';

import { LOCK_MS, MAX_TRIES } from './gate';
import { checkPassword } from './password';

const mockCreate = jest.fn();
const mockDelete = jest.fn(async (..._: unknown[]) => undefined);
jest.mock('@/api/session', () => ({
  createSession: (...a: unknown[]) => mockCreate(...a),
  deleteSession: (...a: unknown[]) => mockDelete(...a),
}));
const mockVerify = jest.fn(async (_hash: string, password: string) => password === 'inovar-teste');
jest.mock('../../modules/argon2', () => ({ verifyArgon2id: (h: string, p: string) => mockVerify(h, p) }));

const pdv = { host: 'pdv', port: 7710, deviceToken: 'aparelho' };
const wrong = new ApiError(401, 'invalid_password', '');

beforeEach(async () => {
  jest.useFakeTimers({ now: 1_000 });
  mockCreate.mockReset().mockResolvedValue({ sessionToken: 'sessao' });
  // Acertar zera os erros do teste anterior.
  jest.setSystemTime(1_000 + LOCK_MS * 10);
  await checkPassword(null, 'hash', 'inovar-teste');
  jest.clearAllMocks();
});

it('colaborador: manda só a senha, e encerra a sessão em seguida', async () => {
  expect(await checkPassword(pdv, 'hash', 'x')).toMatchObject({ ok: true, lockedUntil: 0 });
  expect(mockCreate).toHaveBeenCalledWith({ host: 'pdv', port: 7710 }, 'aparelho', { password: 'x' });
  expect(mockDelete).toHaveBeenCalledWith({ host: 'pdv', port: 7710 }, 'sessao');
  expect(mockVerify).not.toHaveBeenCalled();
});

it('com o PDV conferindo, a senha da Inovar não abre', async () => {
  mockCreate.mockRejectedValue(wrong);
  expect(await checkPassword(pdv, 'hash', 'inovar-teste')).toMatchObject({ ok: false });
  expect(mockVerify).not.toHaveBeenCalled();
});

it('PDV sem conferir (recusa ou não responde) ou fora: vale a da Inovar, e o motivo volta para a tela', async () => {
  for (const error of [new ApiError(422, 'business', 'Sem login.'), new NetworkError('timeout')]) {
    mockCreate.mockRejectedValue(error);
    expect(await checkPassword(pdv, 'hash', 'x')).toMatchObject({ ok: false, pdvError: error });
    expect(await checkPassword(pdv, 'hash', 'inovar-teste')).toMatchObject({ ok: true });
  }
  mockCreate.mockClear();
  expect(await checkPassword(null, 'hash', 'inovar-teste')).toMatchObject({ ok: true });
  expect(await checkPassword(null, null, 'inovar-teste')).toMatchObject({ ok: false });
  expect(mockCreate).not.toHaveBeenCalled();
});

it('no limite de erros trava até para a senha certa, e depois volta', async () => {
  mockCreate.mockRejectedValue(wrong);
  for (let i = 1; i < MAX_TRIES; i++) expect((await checkPassword(pdv, 'hash', 'x')).lockedUntil).toBe(0);
  expect((await checkPassword(pdv, 'hash', 'x')).lockedUntil).toBe(Date.now() + LOCK_MS);
  mockCreate.mockClear().mockResolvedValue({ sessionToken: 'sessao' });
  expect((await checkPassword(pdv, 'hash', 'certa')).ok).toBe(false);
  expect(mockCreate).not.toHaveBeenCalled();
  jest.setSystemTime(Date.now() + LOCK_MS);
  expect((await checkPassword(pdv, 'hash', 'certa')).ok).toBe(true);
});
