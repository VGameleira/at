import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { API_URL, ApiResponse, Page } from '../models/api';
import { Client, ClientPayload } from '../models/client';

@Injectable({
  providedIn: 'root',
})
export class ClientsService {
  private readonly apiUrl = `${API_URL}/clients`;

  constructor(private readonly http: HttpClient) {}

  getClients(
    params: { page?: number; limit?: number; search?: string } = {},
  ): Observable<Page<Client>> {
    return this.http.get<Page<Client>>(this.apiUrl, { params });
  }

  createClient(client: ClientPayload): Observable<Client> {
    return this.http.post<ApiResponse<Client>>(this.apiUrl, client).pipe(map(({ data }) => data));
  }

  updateClient(id: number, client: ClientPayload): Observable<Client> {
    return this.http
      .put<ApiResponse<Client>>(`${this.apiUrl}/${id}`, client)
      .pipe(map(({ data }) => data));
  }

  archiveClient(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
