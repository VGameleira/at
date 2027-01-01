import { HttpErrorResponse } from '@angular/common/http';

export const API_URL = 'http://localhost:3333/api/v1';

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PageMeta {
  total: number;
  perPage: number;
  currentPage: number;
  lastPage: number;
}

export interface Page<T> {
  data: T[];
  meta: PageMeta;
}

export const EMPTY_PAGE_META: PageMeta = { total: 0, perPage: 10, currentPage: 1, lastPage: 1 };

interface ApiError {
  code: string;
  message: string;
  details: Array<{ field?: string; message?: string }>;
}

/** Nomes dos campos da API como aparecem na tela */
const FIELD_LABELS: Record<string, string> = {
  name: 'nome',
  phone: 'telefone',
  price: 'preço',
  description: 'descrição',
  password: 'senha',
};

function apiError(failure: unknown): ApiError | undefined {
  return failure instanceof HttpErrorResponse ? failure.error?.error : undefined;
}

export function errorCode(failure: unknown): string | undefined {
  return apiError(failure)?.code;
}

/** Texto do erro para exibir ao usuário */
export function errorMessage(failure: unknown, fallback: string): string {
  if (failure instanceof HttpErrorResponse && failure.status === 0) {
    return 'Não foi possível conectar ao servidor.';
  }

  const error = apiError(failure);
  if (error?.code === 'VALIDATION_ERROR' && error.details.length > 0) {
    return error.details
      .map(({ field = '', message = '' }) =>
        message.replace(`campo ${field}`, `campo ${FIELD_LABELS[field] ?? field}`),
      )
      .join('. ');
  }
  return error?.message ?? fallback;
}
