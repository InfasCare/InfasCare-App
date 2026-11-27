// Cadastro de responsáveis: telefone com DDD e e-mail (cenário 4, parte de validação).
import { emailValido, normalizarTelefoneBR } from '@/services/validacao';

describe('normalizarTelefoneBR', () => {
  test.each([
    ['(11) 99999-0000', '+5511999990000'],
    ['11999990000', '+5511999990000'],
    ['+55 11 99999-0000', '+5511999990000'],
    ['5511999990000', '+5511999990000'],
    ['1133334444', '+551133334444'],
  ])('aceita %s', (entrada, esperado) => {
    expect(normalizarTelefoneBR(entrada)).toBe(esperado);
  });

  test.each(['', '123', '(05) 99999-0000', '(11) 89999-0000', '+1 415 555 0000', 'abc'])('recusa "%s"', (entrada) => {
    expect(normalizarTelefoneBR(entrada)).toBeNull();
  });
});

describe('emailValido', () => {
  test.each(['a@b.com', 'yas2@gmail.com', ' x@y.com.br '])('aceita %s', (e) => expect(emailValido(e)).toBe(true));
  test.each(['', 'a@b', 'x y@z.com', '@b.com', 'a@.com'])('recusa "%s"', (e) => expect(emailValido(e)).toBe(false));
});
