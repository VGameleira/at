# Progresso

| Fase | Entrega                        | Situação  | Como foi verificada                                                                |
| ---- | ------------------------------ | --------- | ---------------------------------------------------------------------------------- |
| 1    | Auditoria e plano              | Concluída | Leitura completa do código e linha de base medida                                  |
| 2    | Banco                          | Concluída | Subida e descida sobre dados no formato antigo, com valores e chaves conferidos    |
| 3    | Autenticação e autorização     | Concluída | Todas as rotas privadas testadas sem token e com cada papel                        |
| 4    | Clientes                       | Concluída | `clients.spec.ts`                                                                  |
| 5    | Produtos                       | Concluída | `products.spec.ts`                                                                 |
| 6    | Pedidos                        | Concluída | `orders.spec.ts`, com rollback forçado e mudanças concorrentes                     |
| 7    | Dashboard                      | Concluída | `dashboard.spec.ts`                                                                |
| 8    | Paginação e respostas          | Concluída | Parâmetros inválidos e formato de erro testados                                    |
| 9    | Testes                         | Concluída | 112 testes passando no Node 24                                                     |
| 10   | OpenAPI                        | Concluída | Validada com Redocly; Swagger UI aberto em navegador                               |
| 11   | Docker, CI e ambiente          | Parcial   | Passos do CI executados localmente; **imagem Docker e workflow ainda não executados** |
| 12   | Validação e guia do Angular    | Concluída | Build de produção exercitado por HTTP a partir de uma cópia limpa                  |

## Pendente

- **Docker**: o ambiente de desenvolvimento usado não tinha o serviço do Docker. O `Dockerfile` e o
  `docker-compose.yml` não foram construídos. Os comandos que eles executam foram testados fora do contêiner.
- **GitHub Actions**: o workflow só roda após o envio ao GitHub.
- **Email**: o envio foi verificado com um servidor SMTP local, sem autenticação. Falta testar com o
  provedor que será usado.
- **Frontend**: precisa ser adaptado, conforme [FRONTEND_INTEGRATION.md](FRONTEND_INTEGRATION.md).

## Limitações aceitas

- Busca não ignora acentos, e o SQLite só ignora maiúsculas em letras sem acento.
- Processo único (SQLite e limites em memória).
- Tokens expirados são recusados, mas permanecem na tabela até serem removidos.
