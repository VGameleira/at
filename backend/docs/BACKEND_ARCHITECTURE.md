# Arquitetura do backend

AdonisJS 7, TypeScript, Lucid e SQLite. Exige Node.js 24 ou superior.

## Caminho de uma requisição

1. **Middleware global** (`start/kernel.ts`): força JSON, aplica CORS, lê o corpo, Shield e autenticação.
2. **Rota** (`start/routes.ts`): exige autenticação e declara a permissão, como `middleware.can('orders:write')`.
3. **Controller**: valida a entrada com um validator, chama model ou service e monta a resposta.
4. **Service**: regra de negócio e transações.
5. **Transformer**: define os campos que saem. Nada é exposto por acidente.
6. **`app/exceptions/handler.ts`**: converte qualquer falha para o formato único de erro.

## Diretórios

| Diretório              | Conteúdo                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `app/controllers`      | Camada HTTP                                                                             |
| `app/validators`       | Regras de entrada (VineJS). `shared.ts` tem paginação, período e email                  |
| `app/services`         | `order_service`, `order_status`, `dashboard_service`, `password_reset_service`, `money`, `period`, `search` |
| `app/policies`         | `permissions.ts`: a tabela de permissões por papel                                      |
| `app/middleware`       | Autenticação e permissão                                                                |
| `app/models`           | Relacionamentos. As colunas são geradas em `database/schema.ts`                         |
| `app/transformers`     | Formato das respostas                                                                   |
| `app/exceptions`       | `ApiException` e o handler                                                              |
| `app/openapi`          | Especificação OpenAPI                                                                   |
| `app/mails`            | Email de redefinição de senha                                                           |
| `commands`             | `create:admin`                                                                          |
| `database`             | Migrations, seeder e regras de geração do schema                                        |
| `start`                | Rotas, kernel, limites de requisição, fuso e ambiente                                   |
| `tests`                | `unit` e `functional`                                                                   |

## Receitas

**Nova rota**: validator, método no controller, rota com `middleware.can(...)` e operação em
`app/openapi/document.ts`. Os testes de `access_control.spec.ts` falham se a rota ficar pública ou
sem documentação.

**Nova permissão**: acrescente em `app/policies/permissions.ts`.

**Falha esperada**: `throw new ApiException(409, 'CODIGO', 'Mensagem', detalhes)`.

**Nova coluna**: crie uma migration. Ao rodá-la em desenvolvimento, `database/schema.ts` é regenerado;
versione o arquivo. Para o SQLite, use `ALTER TABLE` nativo (veja a decisão 4 em
[ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md)).

**Dentro de uma transação**, passe `{ client: trx }` a toda consulta. O SQLite usa uma única conexão,
e uma consulta fora da transação esperaria por ela até expirar.

## Testes

`npm test`. O banco é sempre `tmp/test.sqlite3`, fixado em `config/database.ts` sem depender de
variáveis. As migrations rodam no início e cada teste funcional roda em uma transação desfeita ao final.

## Limites conhecidos

A aplicação roda como **processo único**: o SQLite é um arquivo local e os contadores de limite de
requisições ficam em memória. Para várias instâncias, troque o banco (as migrations de `1770*` usam
SQL do SQLite e precisariam de adaptação) e o store de `config/limiter.ts`.
