import { isLocked, LOCK_MS, MAX_TRIES, openGate, tryPin } from './pin';

const miss = (times: number, now = 0) => {
  let gate = openGate;
  for (let i = 0; i < times; i++) gate = tryPin(gate, '0000', '1234', now).gate;
  return gate;
};

it('abre com o PIN certo e zera os erros', () => {
  expect(tryPin(miss(MAX_TRIES - 1), '1234', '1234', 0)).toEqual({ ok: true, gate: openGate });
});

it('trava depois de errar o limite, até para o PIN certo', () => {
  const gate = miss(MAX_TRIES);
  expect(isLocked(gate, LOCK_MS - 1)).toBe(true);
  expect(tryPin(gate, '1234', '1234', LOCK_MS - 1).ok).toBe(false);
});

it('volta a aceitar quando o tempo passa', () => {
  expect(tryPin(miss(MAX_TRIES), '1234', '1234', LOCK_MS).ok).toBe(true);
});
