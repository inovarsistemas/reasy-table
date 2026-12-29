import { ApiError, NetworkError } from './errors';
import { loginErrorMessage } from './session';

describe('loginErrorMessage', () => {
  it('mostra só "Senha inválida" para invalid_password, seja qual for o motivo', () => {
    expect(loginErrorMessage(new ApiError(401, 'invalid_password', 'Senha de outro colaborador.'))).toBe('Senha inválida');
  });

  it('mostra o message do PDV nos outros erros', () => {
    const msg = 'Sem internet no PDV: só entra quem já entrou antes com internet.';
    expect(loginErrorMessage(new ApiError(422, 'business', msg))).toBe(msg);
  });

  it('explica a falta de resposta do PDV', () => {
    expect(loginErrorMessage(new NetworkError('timeout'))).toBe('O PDV demorou para responder.');
  });

  it('tem uma mensagem genérica para erros inesperados', () => {
    expect(loginErrorMessage(new TypeError('x'))).toBe('Algo deu errado. Tente de novo.');
  });
});
