# Autenticação e autorização

## Tokens

Tokens opacos do AdonisJS (`oat_...`), enviados em `Authorization: Bearer <token>`. O banco guarda só
o hash. Valem 12 horas (`ACCESS_TOKEN_TTL`) e não são renovados: ao expirar, é preciso novo login.
Cada login cria uma sessão independente, listada em `GET /account/sessions`.

Encerram sessões: logout (a atual), troca de senha (as outras), redefinição de senha por email
(todas), desativação da conta ou troca de senha pelo administrador (todas).

## Papéis

| Permissão         | O que libera                           | ADMIN | OPERATOR |
| ----------------- | -------------------------------------- | :---: | :------: |
| `clients:read`    | Listar e consultar clientes            |   ✓   |    ✓     |
| `clients:write`   | Cadastrar e editar clientes            |   ✓   |    ✓     |
| `clients:archive` | Arquivar e restaurar clientes          |   ✓   |          |
| `products:read`   | Listar e consultar produtos            |   ✓   |    ✓     |
| `products:write`  | Cadastrar, editar, ativar e arquivar   |   ✓   |          |
| `orders:read`     | Consultar pedidos e histórico          |   ✓   |    ✓     |
| `orders:write`    | Criar, avançar e cancelar pedidos      |   ✓   |    ✓     |
| `dashboard:read`  | Indicadores e faturamento              |   ✓   |          |
| `users:manage`    | Gerenciar usuários                     |   ✓   |          |

A fonte é `app/policies/permissions.ts`. Todo usuário gerencia a própria conta (`/account/*`). O papel
é lido do banco a cada requisição, portanto uma mudança vale imediatamente.

## Primeiro administrador

O cadastro público cria sempre `OPERATOR`. O administrador inicial é criado no servidor:

```bash
node ace create:admin --email=voce@exemplo.com --name="Seu Nome"
```

A senha é pedida no terminal ou lida de `ADMIN_PASSWORD`. Não existe como argumento, para não ficar no
histórico do shell. Se o email já existir, a conta é promovida e a senha não muda.
Um administrador não pode rebaixar nem desativar a si mesmo.

## Cadastro público

Operadores leem dados de clientes, então cadastro aberto em produção daria esses dados a qualquer
pessoa. Por isso `SIGNUP_ENABLED` vale `false` por padrão em produção. O administrador cria contas em
`POST /users`.

## Recuperação de senha

Requer `SMTP_HOST`, `MAIL_FROM_ADDRESS` e `PASSWORD_RESET_URL` (página do frontend). Sem elas a rota
responde 503, e um administrador pode definir uma nova senha em `PATCH /users/:id`.

1. `POST /auth/forgot-password` com `{ "email" }` responde sempre 202, exista ou não a conta.
2. O email leva a `PASSWORD_RESET_URL?token=...`. O token vale 60 minutos e um único uso.
3. `POST /auth/reset-password` com `{ "token", "password", "passwordConfirmation" }`.

## Proteções

- Senhas com scrypt, de 8 a 128 caracteres, nunca devolvidas nem registradas.
- Login: 5 falhas para o mesmo IP e conta bloqueiam por 15 minutos.
- `/auth/*`: 20 requisições por minuto por IP. Alterar perfil ou senha: 10 a cada 15 minutos por usuário.
- Pedido de redefinição: 3 por hora por email. O excedente é ignorado em silêncio.
- Mudar o email exige a senha atual, pois o email recupera a conta.
- **Proxy reverso**: defina `TRUST_PROXY` com o endereço dele. Sem isso, todos os usuários parecem ter o
  mesmo IP e compartilham os limites.
- Use HTTPS em produção: o token dá acesso completo a quem o capturar.
