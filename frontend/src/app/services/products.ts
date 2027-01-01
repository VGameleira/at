import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { API_URL, ApiResponse, Page } from '../models/api';
import { Product, ProductPayload } from '../models/product';

@Injectable({
  providedIn: 'root',
})
export class ProductsService {
  private readonly apiUrl = `${API_URL}/products`;

  constructor(private readonly http: HttpClient) {}

  getProducts(
    params: { page?: number; limit?: number; search?: string; status?: 'active' | 'inactive' } = {},
  ): Observable<Page<Product>> {
    return this.http.get<Page<Product>>(this.apiUrl, { params });
  }

  createProduct(product: ProductPayload): Observable<Product> {
    return this.http.post<ApiResponse<Product>>(this.apiUrl, product).pipe(map(({ data }) => data));
  }

  updateProduct(id: number, product: ProductPayload): Observable<Product> {
    return this.http
      .put<ApiResponse<Product>>(`${this.apiUrl}/${id}`, product)
      .pipe(map(({ data }) => data));
  }

  updateStatus(id: number, isActive: boolean): Observable<Product> {
    return this.http
      .patch<ApiResponse<Product>>(`${this.apiUrl}/${id}/status`, { isActive })
      .pipe(map(({ data }) => data));
  }

  archiveProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
