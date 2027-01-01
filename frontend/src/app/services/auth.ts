import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { API_URL, ApiResponse } from '../models/api';
import { User } from '../models/user';

interface Session {
  token: string;
  user: User;
}

const STORAGE_KEY = 'at.session';

function readSession(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly session = signal<Session | null>(readSession());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);

  /** Apenas define o que a tela mostra. Quem garante a permissão é a API. */
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  constructor(private readonly http: HttpClient) {}

  login(email: string, password: string): Observable<ApiResponse<Session>> {
    return this.http.post<ApiResponse<Session>>(`${API_URL}/auth/login`, { email, password }).pipe(
      tap(({ data: { token, user } }) => {
        this.session.set({ token, user });
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
      }),
    );
  }

  /** A sessão local termina mesmo que a API não responda */
  logout(): Observable<unknown> {
    return this.http
      .post(`${API_URL}/account/logout`, {})
      .pipe(finalize(() => this.clearSession()));
  }

  clearSession(): void {
    this.session.set(null);
    sessionStorage.removeItem(STORAGE_KEY);
  }
}
