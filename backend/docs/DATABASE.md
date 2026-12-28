# Banco de dados

SQLite via Lucid. Arquivo definido por `DB_DATABASE` (padrão `tmp/db.sqlite3`).

## Modelo

```mermaid
erDiagram
  users ||--o{ auth_access_tokens : possui
  users ||--o| password_reset_tokens : solicita
  users |o--o{ order_status_histories : registra
  clients ||--o{ orders : faz
  orders ||--|{ order_items : contem
  products ||--o{ order_items : compoe
  orders ||--o{ order_status_histories : tem
```

| Tabela                   | Colunas relevantes                                                                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `users`                  | `full_name`, `email` (único), `password` (scrypt), `role` (`ADMIN`/`OPERATOR`), `is_active`                 |
| `auth_access_tokens`     | `tokenable_id`, `hash`, `last_used_at`, `expires_at`                                                       |
| `password_reset_tokens`  | `user_id` (único), `token_hash` (SHA-256), `expires_at`                                                    |
| `clients`                | `name`, `phone`, `email` (único entre não arquivados), `archived_at`                                       |
| `products`               | `name`, `description`, `price_cents`, `is_active`, `archived_at`                                           |
| `orders`                 | `client_id`, `status`, `total_cents`                                                                       |
| `order_items`            | `order_id`, `product_id`, `product_name`, `quantity`, `unit_price_cents`, `total_cents`                    |
| `order_status_histories` | `order_id`, `user_id`, `from_status` (nulo na criação), `to_status`, `note`, `created_at`                  |

As tabelas têm chave primária `id` e `created_at`. Datas são gravadas em UTC.

## Integridade

- **Chaves estrangeiras**: `RESTRICT` em cliente e produto com pedidos; `CASCADE` do pedido para
  itens e histórico e do usuário para tokens; `SET NULL` do usuário para o histórico.
- **`CHECK`**: status e papel válidos, valores não negativos, quantidade maior que zero.
- **Exclusão**: a API nunca apaga clientes nem produtos, apenas preenche `archived_at`.
- **Índices**: `orders` (`client_id`; `created_at`; `status, created_at`), `order_items` (`order_id`;
  `product_id`), `order_status_histories` (`order_id`; `user_id`), `clients` e `products` (`name`),
  `auth_access_tokens` (`tokenable_id`), além dos únicos.

## Migrations

As seis originais não tiveram o conteúdo alterado. As novas preservam os dados existentes:

| Arquivo                                                 | Efeito                                                         |
| ------------------------------------------------------- | -------------------------------------------------------------- |
| `1770000000000_add_access_control_to_users_table`       | Papel, situação e emails em minúsculas                         |
| `1770000001000_add_email_and_archiving_to_clients_table`| Email e arquivamento                                           |
| `1770000002000_convert_products_price_to_cents`         | `price` → `price_cents`, descrição, arquivamento               |
| `1770000003000_convert_orders_total_to_cents`           | `total` → `total_cents`, `CHECK` de status, índices            |
| `1770000004000_convert_order_items_values_to_cents`     | Valores em centavos, `product_name`, `CHECK` de quantidade     |
| `1770000005000_create_order_status_histories_table`     | Histórico                                                      |
| `1770000006000_create_password_reset_tokens_table`      | Recuperação de senha                                           |

### Ao atualizar um banco que já tem dados

1. Faça uma cópia do arquivo SQLite.
2. Rode `npm run migrate`.
3. Todas as contas existentes viram `OPERATOR`. Promova a sua: `node ace create:admin --email=voce@exemplo.com`.
4. Pedidos antigos ficam sem histórico, pois essa informação nunca foi registrada.
5. Se havia duas contas cujo email só diferia em maiúsculas, uma delas não foi convertida e não
   consegue mais entrar. Resolva manualmente.

## Comandos

```bash
npm run migrate
```

```bash
npm run migrate:rollback
```

```bash
npm run seed
```

O seeder só roda em desenvolvimento e teste, e não faz nada se os dados já existirem. Ele cria
`admin@example.com`, `operadora@example.com` e `operador@example.com`, quatro clientes, cinco produtos
e oito pedidos cobrindo todos os status. A senha é a de `SEED_PASSWORD` ou uma aleatória, exibida no terminal.

## Backup em produção

Não copie o arquivo com a aplicação gravando. Use `sqlite3 db.sqlite3 ".backup copia.sqlite3"`.
