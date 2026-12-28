# Decisões de arquitetura

1. **Tokens opacos em vez de cookie de sessão.** Já eram o padrão do projeto, podem ser revogados na hora
   e dispensam CSRF. Em troca, o frontend precisa guardar o token com cuidado.

2. **Permissões em uma tabela, sem Bouncer.** As regras dependem só do papel, não do dono do recurso. Uma
   tabela e um middleware resolvem sem nova dependência. Se surgir regra por registro, reavalie.

3. **Centavos no banco, reais na API.** O frontend já envia e exibe reais. Converter na borda mantém o
   contrato, e `*Cents` atende a quem precisa calcular.

4. **`ALTER TABLE` nativo nas migrations.** Para remover uma coluna no SQLite, o Knex recria a tabela, o
   que dispararia `CASCADE`/`RESTRICT` das tabelas relacionadas e poderia apagar itens de pedidos.

5. **`DELETE` sempre arquiva.** Um comportamento único é mais previsível do que apagar ou arquivar conforme
   haja pedidos. A remoção definitiva por solicitação do titular (LGPD) não foi implementada.

6. **Unicidade de email garantida pelo índice.** O erro do banco vira 409. Consultar antes de gravar
   deixaria uma janela para duplicidade.

7. **Dashboard apenas para `ADMIN`.** O pedido o descreve como painel administrativo, e ele expõe
   faturamento. Para liberar, edite `dashboard:read` em `app/policies/permissions.ts`.

8. **Produtos: operador só consulta.** Alterar preço é decisão administrativa.

9. **Venda é pedido finalizado, na data de criação.** Os demais ainda podem ser cancelados. Usar uma única
   data faz a contagem e a soma do período falarem dos mesmos pedidos.

10. **Datas sem hora no fuso do negócio** (`REPORT_TIMEZONE`, padrão `America/Sao_Paulo`). Em UTC, os pedidos
    das 21h à meia-noite cairiam no dia seguinte.

11. **Cadastro público desligado por padrão em produção.** Veja [AUTHENTICATION.md](AUTHENTICATION.md).

12. **Gestão de usuários incluída.** Não foi pedida explicitamente, mas sem ela não haveria como criar
    operadores com o cadastro fechado, nem retirar o acesso de alguém.

13. **Limites de requisição em memória.** Coerente com SQLite e processo único. São zerados ao reiniciar.

14. **OpenAPI escrita em TypeScript.** Reaproveita papéis, status e limites do código, entra no build e é
    comparada com as rotas por teste.

15. **Kernel fora dos preloads** (`adonisrc.ts`). `routes` e `kernel` carregados em paralelo falhavam no
    Node 24 com "Cannot access 'middleware' before initialization". As rotas já importam o kernel.

16. **Novas dependências**: `@adonisjs/limiter`, `@adonisjs/mail` (oficiais) e `swagger-ui-dist`, servido
    localmente para não depender de CDN. A telemetria do `@scarf/scarf`, trazida por ele, está desativada.

17. **Docker sem o frontend.** O Compose sobe só a API, pois o frontend é desenvolvido à parte.
