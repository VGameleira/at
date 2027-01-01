import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL, errorCode } from '../models/api';
import { AuthService } from './auth';

/**
 * Envia o token somente para a API e volta ao login quando a sessão expira.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(`${API_URL}/`)) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token();

  return next(
    token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request,
  ).pipe(
    catchError((failure: unknown) => {
      // Ignora respostas de uma sessão anterior à atual
      if (errorCode(failure) === 'UNAUTHENTICATED' && token && auth.token() === token) {
        auth.clearSession();
        void router.navigate(['/login'], { queryParams: { expired: true } });
      }
      return throwError(() => failure);
    }),
  );
};
