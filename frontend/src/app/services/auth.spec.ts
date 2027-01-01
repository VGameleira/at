import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_URL } from '../models/api';
import { AuthService } from './auth';
import { authInterceptor } from './auth.interceptor';

const USER = { id: 1, fullName: 'Ana', email: 'ana@example.com', role: 'ADMIN' as const };

describe('Authentication', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  function login(): AuthService {
    const auth = TestBed.inject(AuthService);
    auth.login('ana@example.com', 'senha').subscribe();
    backend.expectOne(`${API_URL}/auth/login`).flush({ data: { token: 'abc', user: USER } });
    return auth;
  }

  const reject = (path: string, code: string) =>
    backend
      .expectOne(`${API_URL}${path}`)
      .flush({ error: { code, message: '', details: [] } }, { status: 401, statusText: 'x' });

  it('should send the token to the API only', () => {
    const auth = login();
    expect(auth.isAdmin()).toBe(true);

    http.get(`${API_URL}/clients`).subscribe();
    const request = backend.expectOne(`${API_URL}/clients`).request;
    expect(request.headers.get('Authorization')).toBe('Bearer abc');

    http.get('https://other.example/data').subscribe();
    const other = backend.expectOne('https://other.example/data').request;
    expect(other.headers.has('Authorization')).toBe(false);
  });

  it('should restore the session after a reload', () => {
    login();
    const restored = new AuthService(http);
    expect(restored.token()).toBe('abc');
    expect(restored.user()).toEqual(USER);
  });

  it('should go back to the login when the session expires', () => {
    const auth = login();
    http.get(`${API_URL}/clients`).subscribe({ error: () => undefined });
    reject('/clients', 'UNAUTHENTICATED');

    expect(auth.token()).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { expired: true } });
  });

  it('should not treat a wrong password as an expired session', () => {
    TestBed.inject(AuthService)
      .login('ana@example.com', 'errada')
      .subscribe({ error: () => undefined });
    reject('/auth/login', 'INVALID_CREDENTIALS');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should end the local session even if the API fails', () => {
    const auth = login();
    auth.logout().subscribe({ error: () => undefined });
    backend.expectOne(`${API_URL}/account/logout`).error(new ProgressEvent('error'));
    expect(auth.token()).toBeNull();
    expect(sessionStorage.length).toBe(0);
  });
});
