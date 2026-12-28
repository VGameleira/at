# API

Referência completa e interativa: **`http://localhost:3333/docs`** (Swagger UI). A especificação
OpenAPI 3.1 fica em `/docs/openapi.json`. Um teste garante que ela lista exatamente as rotas
registradas. Em produção as duas ficam desligadas, a menos que `API_DOCS_ENABLED=true`.

Base: `/api/v1`. Autenticação: `Authorization: Bearer <token>` (veja [AUTHENTICATION.md](AUTHENTICATION.md)).

## Convenções

**Sucesso** — `message` só aparece em escritas:

```json
{ "data": { "id": 1, "name": "Ana" }, "message": "Cliente cadastrado com sucesso" }
```

**Listagem**

```json
{ "data": [], "meta": { "total": 100, "perPage": 10, "currentPage": 1, "lastPage": 10 } }
```

**Erro** — sempre neste formato, em qualquer status:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dados inválidos",
    "details": [
      { "field": "price", "rule": "min", "message": "O campo price deve ser no mínimo 0.01" }
    ]
  }
}
```

Trate erros por `code`, que é estável. `message` pode mudar.

- **Dinheiro**: cada valor vem duas vezes, em reais (`price`: `19.99`) e em centavos inteiros
  (`priceCents`: `1999`). Use reais para exibir e centavos para calcular. A entrada é em reais.
- **Datas**: ISO 8601 em UTC (`2026-01-31T14:30:00.000Z`).
- **IDs**: inteiros. Um ID não numérico resulta em 404.

### Parâmetros de listagem

| Parâmetro              | Regra                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `page`                 | A partir de 1. Padrão 1                                                            |
| `limit`                | De 1 a 100. Padrão 10                                                              |
| `search`               | Trecho do texto. Não diferencia maiúsculas em letras sem acento                    |
| `sortBy`, `sortOrder`  | Coluna da lista de cada rota; `asc` ou `desc`                                      |
| `startDate`, `endDate` | `AAAA-MM-DD` (dia inteiro no fuso `REPORT_TIMEZONE`) ou data e hora ISO 8601       |

Um parâmetro inválido resulta em 422. Ele nunca é ignorado em silêncio.

## Endpoints

"Todos" significa qualquer usuário autenticado.

| Método e rota                      | Papéis          | Descrição                                                              |
| ---------------------------------- | --------------- | ---------------------------------------------------------------------- |
| `GET /health` (sem prefixo)        | Público         | Situação da aplicação e do banco                                       |
| `POST /auth/signup`                | Público         | Cria um `OPERATOR` (desligado por padrão em produção)                  |
| `POST /auth/login`                 | Público         | Devolve o token                                                        |
| `POST /auth/forgot-password`       | Público         | Envia o link de redefinição                                            |
| `POST /auth/reset-password`        | Público         | Redefine a senha                                                       |
| `GET /account/profile`             | Todos           | Usuário autenticado                                                    |
| `PATCH /account/profile`           | Todos           | Altera nome ou email (email exige `currentPassword`)                   |
| `PUT /account/password`            | Todos           | Altera a senha                                                         |
| `POST /account/logout`             | Todos           | Encerra a sessão atual                                                 |
| `GET /account/sessions`            | Todos           | Lista as próprias sessões                                              |
| `DELETE /account/sessions`         | Todos           | Encerra todas                                                          |
| `DELETE /account/sessions/:id`     | Todos           | Encerra uma                                                            |
| `GET /users`                       | ADMIN           | Lista; filtros `role`, `status`                                        |
| `GET /users/:id`                   | ADMIN           | Consulta                                                               |
| `POST /users`                      | ADMIN           | Cria com qualquer papel                                                |
| `PATCH /users/:id`                 | ADMIN           | Altera dados, papel, senha ou `isActive`                               |
| `GET /clients`                     | ADMIN, OPERATOR | Lista; busca por nome, email e telefone; `archived=true`               |
| `GET /clients/:id`                 | ADMIN, OPERATOR | Consulta                                                               |
| `POST /clients`                    | ADMIN, OPERATOR | Cadastra                                                               |
| `PUT /clients/:id`                 | ADMIN, OPERATOR | Atualiza                                                               |
| `PATCH /clients/:id`               | ADMIN, OPERATOR | Atualiza parcialmente                                                  |
| `DELETE /clients/:id`              | ADMIN           | Arquiva                                                                |
| `POST /clients/:id/restore`        | ADMIN           | Restaura                                                               |
| `GET /products`                    | ADMIN, OPERATOR | Lista; `status=active\|inactive`; ordena por nome e preço; `archived=true` |
| `GET /products/:id`                | ADMIN, OPERATOR | Consulta                                                               |
| `POST /products`                   | ADMIN           | Cadastra                                                               |
| `PUT /products/:id`                | ADMIN           | Atualiza                                                               |
| `PATCH /products/:id`              | ADMIN           | Atualiza parcialmente                                                  |
| `PATCH /products/:id/status`       | ADMIN           | Ativa ou desativa                                                      |
| `DELETE /products/:id`             | ADMIN           | Arquiva e desativa                                                     |
| `POST /products/:id/restore`       | ADMIN           | Restaura, inativo                                                      |
| `GET /orders`                      | ADMIN, OPERATOR | Lista; filtros `status`, `clientId`, período; busca por cliente ou número |
| `GET /orders/:id`                  | ADMIN, OPERATOR | Consulta com cliente e itens                                           |
| `POST /orders`                     | ADMIN, OPERATOR | Cria                                                                   |
| `PATCH /orders/:id/status`         | ADMIN, OPERATOR | Avança ou cancela                                                      |
| `GET /orders/:id/history`          | ADMIN, OPERATOR | Histórico de status                                                    |
| `GET /dashboard/summary`           | ADMIN           | Indicadores; `startDate`, `endDate`                                    |

`PUT` exige os campos obrigatórios. Campos opcionais omitidos (`email`, `description`) são
preservados; envie `null` para removê-los.

## Regras de negócio

### Pedidos

- O cliente deve existir e não estar arquivado. Os produtos devem existir e estar ativos.
- Quantidade inteira de 1 a 10.000, até 100 itens, sem produto repetido.
- Preços vêm do banco. Qualquer preço ou total enviado é descartado.
- Nome e preço do produto são copiados para o item, então mudanças posteriores não afetam o pedido.
- Pedido, itens e primeiro registro do histórico são gravados em uma transação.

```http
POST /api/v1/orders
{ "clientId": 1, "items": [{ "productId": 1, "quantity": 3 }], "note": "Sem cebola" }
```

```json
{
  "data": {
    "id": 1, "clientId": 1, "status": "pending",
    "allowedTransitions": ["preparing", "cancelled"],
    "total": 59.97, "totalCents": 5997,
    "createdAt": "2026-01-31T14:30:00.000Z", "updatedAt": "2026-01-31T14:30:00.000Z",
    "client": { "id": 1, "name": "Ana", "phone": "11999999999", "email": null },
    "items": [
      {
        "id": 1, "orderId": 1, "productId": 1, "productName": "Teclado", "quantity": 3,
        "unitPrice": 19.99, "unitPriceCents": 1999, "total": 59.97, "totalCents": 5997,
        "product": { "id": 1, "name": "Teclado", "price": 19.99, "isActive": true }
      }
    ]
  },
  "message": "Pedido criado com sucesso"
}
```

(`client` e `product` abreviados.)

### Status

| De          | Para                     |
| ----------- | ------------------------ |
| `pending`   | `preparing`, `cancelled` |
| `preparing` | `ready`, `cancelled`     |
| `ready`     | `finished`, `cancelled`  |
| `finished`  | —                        |
| `cancelled` | —                        |

Outra transição resulta em 409 `INVALID_STATUS_TRANSITION`. Use `allowedTransitions` para montar os
botões da tela.

### Dashboard

`orders` e `sales` cobrem todo o histórico. `period` repete os dois para o filtro e é `null` sem
filtro. Vendas somam **apenas pedidos finalizados**. O período considera a **data de criação** do pedido.

## Códigos de erro

| Status | Códigos                                                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 400    | `BAD_REQUEST` (JSON malformado), `INVALID_RESET_TOKEN`                                                                                     |
| 401    | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`                                                                                                   |
| 403    | `FORBIDDEN`, `ACCOUNT_DISABLED`, `SIGNUP_DISABLED`                                                                                         |
| 404    | `NOT_FOUND`, `ROUTE_NOT_FOUND`, `CLIENT_NOT_FOUND`, `PRODUCT_NOT_FOUND`                                                                    |
| 409    | `EMAIL_ALREADY_IN_USE`, `CONFLICT`, `CLIENT_ARCHIVED`, `PRODUCT_ARCHIVED`, `PRODUCT_INACTIVE`, `INVALID_STATUS_TRANSITION`, `CANNOT_CHANGE_OWN_ACCESS` |
| 413    | `PAYLOAD_TOO_LARGE`                                                                                                                        |
| 415    | `UNSUPPORTED_MEDIA_TYPE`                                                                                                                   |
| 422    | `VALIDATION_ERROR`, `INVALID_CURRENT_PASSWORD`                                                                                             |
| 429    | `TOO_MANY_REQUESTS` (com o header `Retry-After`)                                                                                           |
| 500    | `INTERNAL_ERROR` (sem detalhes em produção)                                                                                                |
| 503    | `PASSWORD_RECOVERY_UNAVAILABLE`                                                                                                            |
