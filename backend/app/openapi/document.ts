import { PERMISSIONS, USER_ROLES, type Permission } from '#policies/permissions'
import { ORDER_STATUSES } from '#services/order_status'
import { arrayOf, object, ref, schemas, type Schema } from '#openapi/schemas'

type Operation = {
  tag: string
  summary: string
  description?: string
  /** Omitted on public endpoints; null when any authenticated user is allowed */
  permission?: Permission | null
  body?: string
  query?: Schema[]
  success: Record<number, Schema | null>
  errors?: Record<number, string>
}

const message: Schema = { type: 'string' }
const item = (name: string) => object({ data: ref(name) })
const itemWithMessage = (name: string) => object({ data: ref(name), message })
const onlyMessage = object({ data: { type: 'null' }, message })
const page = (name: string) => object({ data: arrayOf(ref(name)), meta: ref('PaginationMeta') })

const query = (name: string, schema: Schema, description?: string): Schema => ({
  name,
  in: 'query',
  schema,
  ...(description ? { description } : {}),
})
const listQuery = (search: string, sortBy: string[], sortOrder: 'asc' | 'desc' = 'asc') => [
  query('page', { type: 'integer', minimum: 1, default: 1 }),
  query('limit', { type: 'integer', minimum: 1, maximum: 100, default: 10 }),
  query('search', { type: 'string', maxLength: 120 }, search),
  query('sortBy', { type: 'string', enum: sortBy }, 'O primeiro valor é o padrão'),
  query('sortOrder', { type: 'string', enum: ['asc', 'desc'], default: sortOrder }),
]
const periodQuery = [
  query(
    'startDate',
    { type: 'string', example: '2026-01-01' },
    'Início do período pela data de criação do pedido: AAAA-MM-DD ou data e hora ISO 8601'
  ),
  query(
    'endDate',
    { type: 'string', example: '2026-01-31' },
    'Fim do período. Uma data sem hora inclui o dia inteiro'
  ),
]
const archivedQuery = query(
  'archived',
  { type: 'boolean', default: false },
  'Use true para listar somente os arquivados'
)
const activeStatus = query('status', { type: 'string', enum: ['active', 'inactive'] })

const NOT_FOUND = 'NOT_FOUND: recurso inexistente'
const EMAIL_IN_USE = 'EMAIL_ALREADY_IN_USE: o email já está em uso'
const WRONG_PASSWORD = 'VALIDATION_ERROR ou INVALID_CURRENT_PASSWORD'

const operations: Record<string, Record<string, Operation>> = {
  '/health': {
    get: {
      tag: 'Sistema',
      summary: 'Verifica a aplicação e o banco',
      success: { 200: object({ data: object({ status: { type: 'string', const: 'ok' } }) }) },
    },
  },

  '/api/v1/auth/signup': {
    post: {
      tag: 'Autenticação',
      summary: 'Cadastro público',
      description: 'Cria sempre um OPERATOR. Desabilitado por padrão em produção (SIGNUP_ENABLED).',
      body: 'SignupInput',
      success: { 201: itemWithMessage('AuthenticatedUser') },
      errors: { 403: 'SIGNUP_DISABLED', 409: EMAIL_IN_USE, 429: 'TOO_MANY_REQUESTS' },
    },
  },
  '/api/v1/auth/login': {
    post: {
      tag: 'Autenticação',
      summary: 'Login',
      description: 'Bloqueia a conta para o IP por 15 minutos após 5 falhas.',
      body: 'LoginInput',
      success: { 200: itemWithMessage('AuthenticatedUser') },
      errors: { 401: 'INVALID_CREDENTIALS', 403: 'ACCOUNT_DISABLED', 429: 'TOO_MANY_REQUESTS' },
    },
  },
  '/api/v1/auth/forgot-password': {
    post: {
      tag: 'Autenticação',
      summary: 'Solicita a redefinição de senha por email',
      description: 'A resposta é a mesma quando o email não está cadastrado.',
      body: 'ForgotPasswordInput',
      success: { 202: onlyMessage },
      errors: {
        429: 'TOO_MANY_REQUESTS',
        503: 'PASSWORD_RECOVERY_UNAVAILABLE: o envio de email não está configurado',
      },
    },
  },
  '/api/v1/auth/reset-password': {
    post: {
      tag: 'Autenticação',
      summary: 'Redefine a senha com o token recebido por email',
      description: 'O token vale por 60 minutos e um único uso. Encerra todas as sessões.',
      body: 'ResetPasswordInput',
      success: { 200: onlyMessage },
      errors: { 400: 'INVALID_RESET_TOKEN', 429: 'TOO_MANY_REQUESTS' },
    },
  },

  '/api/v1/account/profile': {
    get: {
      tag: 'Conta',
      summary: 'Usuário autenticado',
      permission: null,
      success: { 200: item('User') },
    },
    patch: {
      tag: 'Conta',
      summary: 'Altera nome ou email',
      permission: null,
      body: 'UpdateProfileInput',
      success: { 200: itemWithMessage('User') },
      errors: { 409: EMAIL_IN_USE, 422: WRONG_PASSWORD, 429: 'TOO_MANY_REQUESTS' },
    },
  },
  '/api/v1/account/password': {
    put: {
      tag: 'Conta',
      summary: 'Altera a senha e encerra as outras sessões',
      permission: null,
      body: 'ChangePasswordInput',
      success: { 200: onlyMessage },
      errors: { 422: WRONG_PASSWORD, 429: 'TOO_MANY_REQUESTS' },
    },
  },
  '/api/v1/account/logout': {
    post: {
      tag: 'Conta',
      summary: 'Encerra a sessão atual',
      permission: null,
      success: { 200: onlyMessage },
    },
  },
  '/api/v1/account/sessions': {
    get: {
      tag: 'Conta',
      summary: 'Lista as sessões ativas',
      permission: null,
      success: { 200: object({ data: arrayOf(ref('Session')) }) },
    },
    delete: {
      tag: 'Conta',
      summary: 'Encerra todas as sessões, inclusive a atual',
      permission: null,
      success: { 204: null },
    },
  },
  '/api/v1/account/sessions/{id}': {
    delete: {
      tag: 'Conta',
      summary: 'Encerra uma sessão',
      permission: null,
      success: { 204: null },
      errors: { 404: NOT_FOUND },
    },
  },

  '/api/v1/users': {
    get: {
      tag: 'Usuários',
      summary: 'Lista usuários',
      permission: 'users:manage',
      query: [
        ...listQuery('Nome ou email', ['fullName', 'email', 'createdAt', 'id']),
        query('role', { type: 'string', enum: [...USER_ROLES] }),
        activeStatus,
      ],
      success: { 200: page('User') },
    },
    post: {
      tag: 'Usuários',
      summary: 'Cria um usuário com qualquer papel',
      permission: 'users:manage',
      body: 'CreateUserInput',
      success: { 201: itemWithMessage('User') },
      errors: { 409: EMAIL_IN_USE },
    },
  },
  '/api/v1/users/{id}': {
    get: {
      tag: 'Usuários',
      summary: 'Consulta um usuário',
      permission: 'users:manage',
      success: { 200: item('User') },
      errors: { 404: NOT_FOUND },
    },
    patch: {
      tag: 'Usuários',
      summary: 'Altera dados, papel, senha ou situação',
      description: 'Desativar ou trocar a senha encerra as sessões do usuário.',
      permission: 'users:manage',
      body: 'PatchUserInput',
      success: { 200: itemWithMessage('User') },
      errors: { 404: NOT_FOUND, 409: 'EMAIL_ALREADY_IN_USE ou CANNOT_CHANGE_OWN_ACCESS' },
    },
  },

  '/api/v1/clients': {
    get: {
      tag: 'Clientes',
      summary: 'Lista clientes',
      permission: 'clients:read',
      query: [
        ...listQuery('Nome, email ou telefone', ['name', 'email', 'createdAt', 'id']),
        archivedQuery,
      ],
      success: { 200: page('Client') },
    },
    post: {
      tag: 'Clientes',
      summary: 'Cadastra um cliente',
      permission: 'clients:write',
      body: 'ClientInput',
      success: { 201: itemWithMessage('Client') },
      errors: { 409: EMAIL_IN_USE },
    },
  },
  '/api/v1/clients/{id}': {
    get: {
      tag: 'Clientes',
      summary: 'Consulta um cliente, mesmo arquivado',
      permission: 'clients:read',
      success: { 200: item('Client') },
      errors: { 404: NOT_FOUND },
    },
    put: {
      tag: 'Clientes',
      summary: 'Atualiza um cliente',
      description: 'O email é preservado quando omitido e removido quando nulo.',
      permission: 'clients:write',
      body: 'ClientInput',
      success: { 200: itemWithMessage('Client') },
      errors: { 404: NOT_FOUND, 409: 'EMAIL_ALREADY_IN_USE ou CLIENT_ARCHIVED' },
    },
    patch: {
      tag: 'Clientes',
      summary: 'Atualiza parte de um cliente',
      permission: 'clients:write',
      body: 'PatchClientInput',
      success: { 200: itemWithMessage('Client') },
      errors: { 404: NOT_FOUND, 409: 'EMAIL_ALREADY_IN_USE ou CLIENT_ARCHIVED' },
    },
    delete: {
      tag: 'Clientes',
      summary: 'Arquiva um cliente',
      permission: 'clients:archive',
      success: { 204: null },
      errors: { 404: NOT_FOUND },
    },
  },
  '/api/v1/clients/{id}/restore': {
    post: {
      tag: 'Clientes',
      summary: 'Restaura um cliente arquivado',
      permission: 'clients:archive',
      success: { 200: itemWithMessage('Client') },
      errors: { 404: NOT_FOUND, 409: EMAIL_IN_USE },
    },
  },

  '/api/v1/products': {
    get: {
      tag: 'Produtos',
      summary: 'Lista produtos',
      permission: 'products:read',
      query: [
        ...listQuery('Nome', ['name', 'price', 'createdAt', 'id']),
        activeStatus,
        archivedQuery,
      ],
      success: { 200: page('Product') },
    },
    post: {
      tag: 'Produtos',
      summary: 'Cadastra um produto',
      permission: 'products:write',
      body: 'CreateProductInput',
      success: { 201: itemWithMessage('Product') },
    },
  },
  '/api/v1/products/{id}': {
    get: {
      tag: 'Produtos',
      summary: 'Consulta um produto, mesmo arquivado',
      permission: 'products:read',
      success: { 200: item('Product') },
      errors: { 404: NOT_FOUND },
    },
    put: {
      tag: 'Produtos',
      summary: 'Atualiza um produto',
      description: 'A descrição é preservada quando omitida e removida quando nula.',
      permission: 'products:write',
      body: 'UpdateProductInput',
      success: { 200: itemWithMessage('Product') },
      errors: { 404: NOT_FOUND, 409: 'PRODUCT_ARCHIVED' },
    },
    patch: {
      tag: 'Produtos',
      summary: 'Atualiza parte de um produto',
      permission: 'products:write',
      body: 'PatchProductInput',
      success: { 200: itemWithMessage('Product') },
      errors: { 404: NOT_FOUND, 409: 'PRODUCT_ARCHIVED' },
    },
    delete: {
      tag: 'Produtos',
      summary: 'Arquiva e desativa um produto',
      permission: 'products:write',
      success: { 204: null },
      errors: { 404: NOT_FOUND },
    },
  },
  '/api/v1/products/{id}/status': {
    patch: {
      tag: 'Produtos',
      summary: 'Ativa ou desativa um produto',
      permission: 'products:write',
      body: 'ProductStatusInput',
      success: { 200: itemWithMessage('Product') },
      errors: { 404: NOT_FOUND, 409: 'PRODUCT_ARCHIVED' },
    },
  },
  '/api/v1/products/{id}/restore': {
    post: {
      tag: 'Produtos',
      summary: 'Restaura um produto arquivado, que volta inativo',
      permission: 'products:write',
      success: { 200: itemWithMessage('Product') },
      errors: { 404: NOT_FOUND },
    },
  },

  '/api/v1/orders': {
    get: {
      tag: 'Pedidos',
      summary: 'Lista pedidos com cliente e itens',
      permission: 'orders:read',
      query: [
        ...listQuery(
          'Nome do cliente ou número do pedido',
          ['createdAt', 'total', 'status', 'id'],
          'desc'
        ),
        query('status', { type: 'string', enum: [...ORDER_STATUSES] }),
        query('clientId', { type: 'integer' }),
        ...periodQuery,
      ],
      success: { 200: page('Order') },
    },
    post: {
      tag: 'Pedidos',
      summary: 'Cria um pedido',
      description: 'Os valores são calculados com os preços do banco, em uma única transação.',
      permission: 'orders:write',
      body: 'CreateOrderInput',
      success: { 201: itemWithMessage('Order') },
      errors: {
        404: 'CLIENT_NOT_FOUND ou PRODUCT_NOT_FOUND',
        409: 'CLIENT_ARCHIVED ou PRODUCT_INACTIVE',
      },
    },
  },
  '/api/v1/orders/{id}': {
    get: {
      tag: 'Pedidos',
      summary: 'Consulta um pedido',
      permission: 'orders:read',
      success: { 200: item('Order') },
      errors: { 404: NOT_FOUND },
    },
  },
  '/api/v1/orders/{id}/status': {
    patch: {
      tag: 'Pedidos',
      summary: 'Avança ou cancela um pedido',
      description:
        'pending → preparing → ready → finished. Os três primeiros também podem ir para cancelled.',
      permission: 'orders:write',
      body: 'OrderStatusInput',
      success: { 200: itemWithMessage('Order') },
      errors: { 404: NOT_FOUND, 409: 'INVALID_STATUS_TRANSITION' },
    },
  },
  '/api/v1/orders/{id}/history': {
    get: {
      tag: 'Pedidos',
      summary: 'Histórico de status, do mais antigo ao mais recente',
      permission: 'orders:read',
      success: { 200: object({ data: arrayOf(ref('OrderStatusHistory')) }) },
      errors: { 404: NOT_FOUND },
    },
  },

  '/api/v1/dashboard/summary': {
    get: {
      tag: 'Dashboard',
      summary: 'Indicadores gerais e do período',
      permission: 'dashboard:read',
      query: periodQuery,
      success: { 200: item('DashboardSummary') },
    },
  },
}

const json = (schema: Schema) => ({ content: { 'application/json': { schema } } })

/** "patch" and "/api/v1/orders/{id}/status" become "patchOrdersIdStatus" */
const operationId = (method: string, path: string) =>
  method +
  path
    .replace('/api/v1', '')
    .split(/[^a-z]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')

function toOperation(method: string, path: string, operation: Operation) {
  const { permission } = operation
  const isPrivate = permission !== undefined
  const errors = {
    ...(isPrivate ? { 401: 'UNAUTHENTICATED: token ausente, inválido ou expirado' } : {}),
    ...(permission ? { 403: 'FORBIDDEN: papel sem permissão' } : {}),
    ...(operation.body || operation.query ? { 422: 'VALIDATION_ERROR: dados inválidos' } : {}),
    ...operation.errors,
  }
  const access = permission && `Papéis: ${PERMISSIONS[permission].join(', ')}.`

  return {
    operationId: operationId(method, path),
    tags: [operation.tag],
    summary: operation.summary,
    description: [operation.description, access].filter(Boolean).join('\n\n'),
    security: isPrivate ? [{ bearerAuth: [] }] : [],
    parameters: [
      ...(path.includes('{id}')
        ? [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }]
        : []),
      ...(operation.query ?? []),
    ],
    ...(operation.body ? { requestBody: { required: true, ...json(ref(operation.body)) } } : {}),
    responses: {
      ...Object.fromEntries(
        Object.entries(operation.success).map(([status, schema]) => [
          status,
          { description: 'Sucesso', ...(schema ? json(schema) : {}) },
        ])
      ),
      ...Object.fromEntries(
        Object.entries(errors).map(([status, description]) => [
          status,
          { description, ...json(ref('Error')) },
        ])
      ),
    },
  }
}

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'AT - Order Management System',
    version: '1.0.0',
    description:
      'API de gestão de clientes, produtos e pedidos. Autentique-se em /api/v1/auth/login e envie o token no header Authorization: Bearer.',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } },
    schemas,
  },
  paths: Object.fromEntries(
    Object.entries(operations).map(([path, methods]) => [
      path,
      Object.fromEntries(
        Object.entries(methods).map(([method, operation]) => [
          method,
          toOperation(method, path, operation),
        ])
      ),
    ])
  ),
}
