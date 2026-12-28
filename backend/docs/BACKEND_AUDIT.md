# Auditoria do backend

Estado analisado: commit `a474c9d`, antes desta implementação. As referências de arquivo
e o comportamento descrito são os daquele commit. A coluna "Situação" indica o que foi feito.

## Linha de base medida

| Verificação                         | Resultado inicial                                                    |
| ----------------------------------- | -------------------------------------------------------------------- |
| `npm run typecheck`                 | Passa                                                                |
| `npm run lint`                      | **Falha**: 12 erros de formatação                                    |
| `node ace test`                     | `NO TESTS EXECUTED`: não havia nenhum teste                          |
| `npm audit`                         | 13 vulnerabilidades (1 crítica, 12 moderadas), todas transitivas     |
| Documentação, seeders, CI e Docker  | Inexistentes                                                         |
| Node.js                             | AdonisJS 7 declara `>=24`, sem que o projeto documentasse isso       |

## Problemas críticos

| #  | Problema                                                                                                                                                              | Onde                         | Situação |
| -- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | -------- |
| C1 | Todas as rotas de clientes, produtos e pedidos eram **públicas**: qualquer pessoa lia dados pessoais e alterava preços e pedidos. `auth` só protegia `/account/*`.    | `start/routes.ts`            | Corrigido |
| C2 | Nenhuma autorização: `users` não tinha papel.                                                                                                                         | `users`, rotas               | Corrigido |
| C3 | Criação de pedido **sem transação**: o pedido era gravado com `total = 0`, depois os itens, depois o total. Uma falha no meio deixava pedido órfão.                    | `orders_controller.ts#store` | Corrigido |
| C4 | Dinheiro em ponto flutuante: `Number(price) * quantity` somado em `float` e gravado em `DECIMAL`, que no SQLite é `REAL`.                                              | `orders_controller.ts`, migrations | Corrigido |

## Problemas altos

| #  | Problema                                                                                                                         | Onde                        | Situação |
| -- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------- |
| A1 | `quantity` aceitava frações (`1.5`); IDs também aceitavam decimais.                                                              | `validators/order.ts`       | Corrigido |
| A2 | Preço aceitava qualquer número de casas decimais e não tinha teto.                                                               | `validators/product.ts`     | Corrigido |
| A3 | Login sem limite de tentativas (força bruta).                                                                                    | rotas de `auth`             | Corrigido |
| A4 | Tokens de acesso sem expiração e sem meio de listar ou revogar sessões.                                                          | `models/user.ts`            | Corrigido |
| A5 | CORS: `origin: []` fora de desenvolvimento bloqueava todo frontend em produção, e `CORS_ORIGIN` do `.env.example` não era lida.   | `config/cors.ts`            | Corrigido |
| A6 | Testes usariam o **mesmo arquivo SQLite** do desenvolvimento.                                                                    | `config/database.ts`        | Corrigido |
| A7 | Mudança de status sem histórico nem responsável, e sem proteção contra duas mudanças concorrentes.                               | `orders_controller.ts`      | Corrigido |
| A8 | O banco era gravado em `tmp/` relativo à aplicação. Em produção isso é `build/tmp`, apagado a cada build.                         | `config/database.ts`        | Corrigido com `DB_DATABASE` |

## Problemas médios

| #   | Problema                                                                                                                            | Situação |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | -------- |
| M1  | Listagens sem paginação, filtro nem limite.                                                                                         | Corrigido |
| M2  | Três formatos de sucesso (modelo cru, `{data}`, `{message}`) e três de erro (`{message}`, `{errors}`, Youch com stack trace).       | Corrigido |
| M3  | Sem índices em `orders.client_id`, `orders.status`, `orders.created_at`, `order_items.*`. SQLite não indexa chaves estrangeiras.    | Corrigido |
| M4  | Nenhuma restrição `CHECK`: o banco aceitava qualquer status, preço negativo ou quantidade zero.                                     | Corrigido |
| M5  | Produto repetido no mesmo pedido retornava o erro enganoso "invalid or inactive".                                                   | Corrigido |
| M6  | `PATCH /orders/:id/status` respondia sem `client` e `items`; o frontend substitui o pedido pela resposta e perdia esses dados.      | Corrigido |
| M7  | `isActive` voltava como `0`/`1` nas leituras (SQLite) e como booleano nas escritas.                                                 | Corrigido |
| M8  | Email sensível a maiúsculas: permitia contas duplicadas e falha de login.                                                           | Corrigido |
| M9  | Datas gravadas no fuso do processo. Sem `TZ=UTC` no ambiente, os horários ficariam ambíguos.                                        | Corrigido |
| M10 | Telefone aceitava qualquer texto de 8 a 30 caracteres.                                                                              | Corrigido |
| M11 | `/products/abc` chegava até a consulta ao banco.                                                                                    | Corrigido |
| M12 | Faltavam: consulta individual, `PATCH`, exclusão, email de cliente, descrição de produto, edição de perfil e senha, dashboard.       | Corrigido |

## Verificado, sem problema encontrado

- **SQL Injection**: as consultas usam o query builder com parâmetros. As novas usam lista fechada
  de colunas em `sortBy` e escapam os curingas do `LIKE`.
- **XSS**: a API responde apenas JSON e o Angular escapa interpolação. `nosniff` e `X-Frame-Options`
  já vinham do Shield. O texto é guardado como recebido, e o escape cabe a quem exibe.
- **Senhas**: hash scrypt via `withAuthFinder`; `password` não é serializado; `verifyCredentials`
  protege contra enumeração por tempo de resposta.
- **Integridade referencial**: chaves estrangeiras com `RESTRICT`/`CASCADE` corretos.
- **CSRF**: desabilitado, o que é adequado porque a autenticação é por header `Authorization`.

## Impacto no frontend atual

Proteger as rotas e paginar as listagens são requisitos incompatíveis com o frontend como está:
ele não tem login e espera arrays puros. As telas de clientes, produtos e pedidos **deixam de
funcionar** até serem adaptadas. Veja [FRONTEND_INTEGRATION.md](FRONTEND_INTEGRATION.md).
