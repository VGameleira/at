import { HttpClient } from '@angular/common/http';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { OrdersService } from './orders';

describe('OrdersService', () => {
  it('should create an order and unwrap it', async () => {
    const order = { id: 10, clientId: 3, status: 'pending', total: 280 };
    const post = vi.fn().mockReturnValue(of({ data: order, message: 'ok' }));
    const service = new OrdersService({ post } as unknown as HttpClient);
    const payload = { clientId: 3, items: [{ productId: 2, quantity: 2 }] };

    expect(await firstValueFrom(service.createOrder(payload))).toEqual(order);
    expect(post).toHaveBeenCalledWith('http://localhost:3333/api/v1/orders', payload);
  });
});
