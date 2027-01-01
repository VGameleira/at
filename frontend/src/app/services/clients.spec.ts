import { HttpClient } from '@angular/common/http';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ClientsService } from './clients';

describe('ClientsService', () => {
  const client = { id: 1, name: 'Maria', phone: '11999999999', email: null };

  it('should fetch a page of clients', async () => {
    const page = { data: [client], meta: { total: 1, perPage: 10, currentPage: 1, lastPage: 1 } };
    const get = vi.fn().mockReturnValue(of(page));
    const service = new ClientsService({ get } as unknown as HttpClient);

    expect(await firstValueFrom(service.getClients({ page: 1, search: 'mar' }))).toEqual(page);
    expect(get).toHaveBeenCalledWith('http://localhost:3333/api/v1/clients', {
      params: { page: 1, search: 'mar' },
    });
  });

  it('should unwrap the created client', async () => {
    const post = vi.fn().mockReturnValue(of({ data: client, message: 'ok' }));
    const service = new ClientsService({ post } as unknown as HttpClient);
    const payload = { name: 'Maria', phone: '11999999999', email: null };

    expect(await firstValueFrom(service.createClient(payload))).toEqual(client);
    expect(post).toHaveBeenCalledWith('http://localhost:3333/api/v1/clients', payload);
  });
});
