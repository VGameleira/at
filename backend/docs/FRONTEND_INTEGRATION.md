# Integração com o Angular

As telas de login, clientes, produtos e pedidos já usam este contrato. Ainda não há tela para painel,
usuários, perfil, cadastro e recuperação de senha.

## O que mudou em relação à primeira versão da API

| Antes                                               | Agora                                                                      |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| Rotas abertas                                       | Exigem `Authorization: Bearer <token>`. É necessária uma tela de login     |
| Listagens devolviam um array                        | Devolvem `{ data, meta }`, com 10 itens por página (máximo 100)            |
| Criação, edição e consulta devolviam o objeto       | Devolvem `{ data, message }`                                               |
| Erros em formatos variados                          | `{ error: { code, message, details } }`                                    |
| Transição de status inválida e produto inativo: 400 | 409                                                                        |
| Login com senha errada: 400                         | 401                                                                        |
| Cadastro: 200                                       | 201                                                                        |

**Continuam iguais**: caminhos e métodos, corpos enviados, `price`, `unitPrice` e `total` em reais,
`client` e `items[].product` dentro do pedido. A resposta da troca de status agora traz o pedido
completo, o que resolve a perda de cliente e itens na tela após a atualização.

## Ambiente

Backend em `http://localhost:3333`. A origem do Angular deve estar em `CORS_ORIGIN`
(`http://localhost:4200`, várias separadas por vírgula). Não use `withCredentials`: não há cookies.

## Tipos e erros

```ts
export interface ApiResponse<T> { data: T; message?: string }
export interface Page<T> {
  data: T[];
  meta: { total: number; perPage: number; currentPage: number; lastPage: number };
}
export interface ApiError {
  error: { code: string; message: string; details: { field?: string; message?: string }[] };
}

export type Role = 'ADMIN' | 'OPERATOR';
export interface User { id: number; fullName: string | null; email: string; role: Role }
export interface Client { id: number; name: string; phone: string; email: string | null }
export interface Product {
  id: number; name: string; description: string | null;
  price: number; priceCents: number; isActive: boolean;
}
export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'finished' | 'cancelled';
export interface Order {
  id: number; clientId: number; status: OrderStatus; allowedTransitions: OrderStatus[];
  total: number; totalCents: number; createdAt: string; client: Client;
  items: {
    id: number; productId: number; productName: string; quantity: number;
    unitPrice: number; total: number; product: Product;
  }[];
}
```

## Onde guardar o token

Qualquer script na página lê `localStorage` e `sessionStorage`; a proteção contra isso é não
introduzir XSS (evite `bypassSecurityTrust*` e scripts de terceiros).

- **Recomendado: `sessionStorage`**. Sobrevive ao recarregar e some ao fechar a aba.
- **Só em memória** é mais seguro, mas recarregar a página exige novo login.
- **`localStorage`** mantém a sessão entre abas e reinícios, com maior tempo de exposição.

Nunca coloque o token em URL ou log. O papel do usuário no frontend serve para esconder botões: quem
garante a permissão é a API.

## Login, logout e perfil

```ts
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = 'http://localhost:3333/api/v1';
  readonly user = signal<User | null>(null);

  get token(): string | null {
    return sessionStorage.getItem('token');
  }

  login(email: string, password: string) {
    return this.http
      .post<ApiResponse<{ user: User; token: string; expiresAt: string }>>(
        `${this.api}/auth/login`, { email, password })
      .pipe(tap(({ data }) => {
        sessionStorage.setItem('token', data.token);
        this.user.set(data.user);
      }));
  }

  /** Chame ao iniciar a aplicação, se houver token */
  loadProfile() {
    return this.http
      .get<ApiResponse<User>>(`${this.api}/account/profile`)
      .pipe(tap(({ data }) => this.user.set(data)));
  }

  logout() {
    return this.http.post(`${this.api}/account/logout`, {}).pipe(finalize(() => this.clear()));
  }

  clear(): void {
    sessionStorage.removeItem('token');
    this.user.set(null);
  }
}
```

## Interceptor

```ts
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const { token } = auth;
  const isApi = request.url.startsWith('http://localhost:3333/');

  return next(
    token && isApi
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request,
  ).pipe(
    catchError((failure: HttpErrorResponse) => {
      // INVALID_CREDENTIALS também é 401 e deve ser tratado pela tela de login
      if (failure.error?.error?.code === 'UNAUTHENTICATED') {
        auth.clear();
        router.navigateByUrl('/login');
      }
      return throwError(() => failure);
    }),
  );
};

// app.config.ts
provideHttpClient(withInterceptors([authInterceptor]))
```

O teste de `isApi` impede que o token seja enviado a outros domínios.

## Clientes e produtos

```ts
getClients(page = 1, search = ''): Observable<Page<Client>> {
  return this.http.get<Page<Client>>(`${this.api}/clients`, { params: { page, limit: 20, search } });
}

createClient(client: { name: string; phone: string; email?: string | null }) {
  return this.http.post<ApiResponse<Client>>(`${this.api}/clients`, client).pipe(map((r) => r.data));
}

// Requer ADMIN. O preço é enviado em reais, com até duas casas decimais
createProduct(product: { name: string; price: number; description?: string | null; isActive?: boolean }) {
  return this.http.post<ApiResponse<Product>>(`${this.api}/products`, product).pipe(map((r) => r.data));
}
```

Para o seletor do formulário de pedido, busque apenas os disponíveis:
`GET /products?status=active&limit=100&search=...`. Com mais de 100 produtos, use a busca.

## Pedidos

```ts
getOrders(filters: { page?: number; status?: OrderStatus; startDate?: string; endDate?: string }) {
  return this.http.get<Page<Order>>(`${this.api}/orders`, { params: { ...filters } });
}

// Não envie preços: são ignorados
createOrder(clientId: number, items: { productId: number; quantity: number }[]) {
  return this.http
    .post<ApiResponse<Order>>(`${this.api}/orders`, { clientId, items })
    .pipe(map((r) => r.data));
}

updateStatus(id: number, status: OrderStatus, note?: string) {
  return this.http
    .patch<ApiResponse<Order>>(`${this.api}/orders/${id}/status`, { status, note })
    .pipe(map((r) => r.data));
}
```

Ofereça somente as opções de `order.allowedTransitions`. Hoje a tela lista os cinco status, e a
maioria seria recusada. Um 409 `INVALID_STATUS_TRANSITION` indica que outra pessoa mudou o pedido:
recarregue-o.

## Dashboard

Requer `ADMIN`.

```ts
getSummary(startDate?: string, endDate?: string) {
  return this.http.get<ApiResponse<DashboardSummary>>(`${this.api}/dashboard/summary`, {
    params: { ...(startDate && { startDate }), ...(endDate && { endDate }) },
  });
}
```

```json
{
  "data": {
    "clients": { "total": 42 },
    "products": { "active": 17 },
    "orders": { "total": 120, "pending": 3, "preparing": 2, "ready": 1, "finished": 104, "cancelled": 10 },
    "sales": { "total": 8450.5, "totalCents": 845050 },
    "period": {
      "from": "2026-01-01T03:00:00.000Z",
      "until": "2026-02-01T03:00:00.000Z",
      "orders": { "total": 30, "pending": 3, "preparing": 2, "ready": 1, "finished": 22, "cancelled": 2 },
      "sales": { "total": 1980, "totalCents": 198000 }
    }
  }
}
```

`until` é exclusivo. Sem filtro, `period` é `null`.

## Erros nos formulários

```ts
error: (failure: HttpErrorResponse) => {
  const { code, message, details } = (failure.error as ApiError).error;
  if (code === 'VALIDATION_ERROR') {
    for (const { field, message } of details) this.form.get(field!)?.setErrors({ api: message });
  } else {
    this.message.set(message);
  }
}
```

Se a API estiver fora do ar, `failure.status` é 0 e não há corpo: trate antes de ler `error`.
