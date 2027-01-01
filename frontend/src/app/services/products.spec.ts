import { HttpClient } from '@angular/common/http';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ProductsService } from './products';

describe('ProductsService', () => {
  const product = { id: 1, name: 'Teclado', price: 200, description: null, isActive: true };

  it('should fetch only active products when asked', async () => {
    const page = { data: [product], meta: { total: 1, perPage: 10, currentPage: 1, lastPage: 1 } };
    const get = vi.fn().mockReturnValue(of(page));
    const service = new ProductsService({ get } as unknown as HttpClient);

    expect(await firstValueFrom(service.getProducts({ status: 'active' }))).toEqual(page);
    expect(get).toHaveBeenCalledWith('http://localhost:3333/api/v1/products', {
      params: { status: 'active' },
    });
  });

  it('should unwrap the product after changing its status', async () => {
    const patch = vi.fn().mockReturnValue(of({ data: product }));
    const service = new ProductsService({ patch } as unknown as HttpClient);

    expect(await firstValueFrom(service.updateStatus(1, true))).toEqual(product);
    expect(patch).toHaveBeenCalledWith('http://localhost:3333/api/v1/products/1/status', {
      isActive: true,
    });
  });
});
