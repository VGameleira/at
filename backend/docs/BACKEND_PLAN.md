# Plano do backend

## Diagnóstico

A base (AdonisJS 7, Lucid, VineJS, access tokens) é adequada e foi mantida. O que faltava era
proteção de acesso, consistência transacional e financeira, padronização e testes. O detalhamento
está em [BACKEND_AUDIT.md](BACKEND_AUDIT.md).

## Arquitetura recomendada

Camadas simples, sem repositórios nem DTOs adicionais:

`rota → middleware (auth, permissão) → controller → validator → service → model`,
com `transformer` na saída e um handler único de exceções.

Services existem apenas onde há regra de negócio. O CRUD simples fica no controller.
Veja [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md).

## Funcionalidades a implementar

- Autenticação: expiração e gestão de sessões, perfil, troca e recuperação de senha, limite de tentativas.
- Autorização por papel (`ADMIN`, `OPERATOR`) e gestão de usuários pelo administrador.
- CRUD completo de clientes e produtos, com arquivamento.
- Pedidos atômicos, valores em centavos, máquina de estados e histórico persistido.
- Dashboard com agregação no banco.

## Melhorias necessárias

- Paginação, filtros e formato único de sucesso e erro.
- Migrations com centavos, restrições, índices e histórico, preservando dados existentes.
- Seeders, testes com banco isolado, OpenAPI, Docker e CI.

## Ordem de execução e critérios de conclusão

| Fase | Entrega                         | Concluída quando                                                         |
| ---- | ------------------------------- | ------------------------------------------------------------------------ |
| 1    | Auditoria e plano               | Documentos escritos, linha de base medida                                |
| 2    | Banco                           | Migrations sobem, descem e preservam dados já gravados                   |
| 3    | Autenticação e autorização      | Rotas privadas respondem 401/403; testes por papel                       |
| 4    | Clientes                        | CRUD, busca e arquivamento testados                                      |
| 5    | Produtos                        | CRUD, status e arquivamento testados                                     |
| 6    | Pedidos                         | Preço do banco, rollback e todas as transições testados                  |
| 7    | Dashboard                       | Indicadores e filtro de período testados                                 |
| 8    | Respostas e paginação           | Formato único em todas as rotas, com limite máximo                       |
| 9    | Testes                          | Suíte passa em banco isolado                                             |
| 10   | OpenAPI                         | Toda rota registrada consta na especificação, garantido por teste        |
| 11   | Docker, CI e ambiente           | Workflow e scripts prontos; build de produção executa                    |
| 12   | Validação e integração Angular  | Lint, typecheck, testes, build e fluxo real via HTTP verificados         |

O acompanhamento fica em [IMPLEMENTATION_PROGRESS.md](IMPLEMENTATION_PROGRESS.md) e as decisões em
[ARCHITECTURE_DECISIONS.md](ARCHITECTURE_DECISIONS.md).
