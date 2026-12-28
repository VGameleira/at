# Sistema de Pedidos

Aplicação completa com backend em AdonisJS e frontend em Angular, para gerenciamento de clientes, produtos e pedidos.

## Tecnologias

- Backend: AdonisJS
- Frontend: Angular
- Banco: SQLite
- ORM: Lucid

## Estrutura

- `backend/` — API REST
- `frontend/` — interface web

## Como executar

### Backend

Requer Node.js 24 ou superior.

```bash
cd backend
npm install
cp .env.example .env
node ace generate:key
npm run migrate
npm run seed
npm run dev
```

`npm run seed` cria dados de demonstração e mostra a senha de `admin@example.com`. Para começar sem
eles, crie só o administrador com `node ace create:admin`.

A API fica em `http://localhost:3333/api/v1` e a documentação interativa em `http://localhost:3333/docs`.

| Comando              | Ação                                       |
| -------------------- | ------------------------------------------ |
| `npm test`           | Testes, em banco isolado                   |
| `npm run lint`       | Lint                                       |
| `npm run typecheck`  | Verificação de tipos                       |
| `npm run build`      | Build de produção                          |

Com Docker, a partir da raiz:

```bash
APP_KEY=$(openssl rand -hex 32) docker compose up --build
```

Guarde o valor de `APP_KEY` em um arquivo `.env` na raiz para reutilizá-lo. Crie o administrador com
`docker compose exec -it backend node ace create:admin`.

### Frontend

```bash
cd frontend
npm install
npm start
```

## Funcionalidades

- Cadastro de clientes
- Cadastro de produtos
- Ativação e inativação de produtos
- Criação de pedidos
- Atualização de status de pedidos
- Visualização de pedidos e itens
- Autenticação com papéis (administrador e operador)
- Histórico de status e indicadores de vendas

## Documentação do backend

- [Integração com o Angular](backend/docs/FRONTEND_INTEGRATION.md)
- [API](backend/docs/API.md) e [autenticação](backend/docs/AUTHENTICATION.md)
- [Arquitetura](backend/docs/BACKEND_ARCHITECTURE.md), [banco](backend/docs/DATABASE.md) e [decisões](backend/docs/ARCHITECTURE_DECISIONS.md)
- [Auditoria](backend/docs/BACKEND_AUDIT.md), [plano](backend/docs/BACKEND_PLAN.md) e [progresso](backend/docs/IMPLEMENTATION_PROGRESS.md)
