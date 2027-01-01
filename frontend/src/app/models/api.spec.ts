import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { errorMessage } from './api';

const failure = (status: number, error?: unknown) =>
  new HttpErrorResponse({ status, error: error && { error } });

describe('errorMessage', () => {
  it('should describe validation errors with the names used on screen', () => {
    const details = [{ field: 'phone', message: 'O formato do campo phone é inválido' }];
    expect(
      errorMessage(failure(422, { code: 'VALIDATION_ERROR', message: 'x', details }), ''),
    ).toBe('O formato do campo telefone é inválido');
  });

  it('should use the message of the API, or the fallback without one', () => {
    expect(
      errorMessage(failure(409, { code: 'X', message: 'Email em uso', details: [] }), ''),
    ).toBe('Email em uso');
    expect(errorMessage(failure(500), 'Falhou')).toBe('Falhou');
  });

  it('should explain when the server is unreachable', () => {
    expect(errorMessage(failure(0), 'Falhou')).toBe('Não foi possível conectar ao servidor.');
  });
});
