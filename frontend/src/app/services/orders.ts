import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { API_URL, ApiResponse, Page } from '../models/api';
import { Order, OrderItemPayload, OrderStatus } from '../models/order';

@Injectable({
  providedIn: 'root',
})
export class OrdersService {
  private readonly apiUrl = `${API_URL}/orders`;

  constructor(private readonly http: HttpClient) {}

  getOrders(
    params: { page?: number; limit?: number; search?: string; status?: OrderStatus } = {},
  ): Observable<Page<Order>> {
    return this.http.get<Page<Order>>(this.apiUrl, { params });
  }

  createOrder(payload: { clientId: number; items: OrderItemPayload[] }): Observable<Order> {
    return this.http.post<ApiResponse<Order>>(this.apiUrl, payload).pipe(map(({ data }) => data));
  }

  updateStatus(id: number, status: OrderStatus): Observable<Order> {
    return this.http
      .patch<ApiResponse<Order>>(`${this.apiUrl}/${id}/status`, { status })
      .pipe(map(({ data }) => data));
  }
}
