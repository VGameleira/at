import { USER_ROLES } from '#policies/permissions'
import { MAX_PRICE } from '#services/money'
import { ORDER_STATUSES } from '#services/order_status'

export type Schema = Record<string, unknown>

export const ref = (name: string): Schema => ({ $ref: `#/components/schemas/${name}` })
export const arrayOf = (items: Schema): Schema => ({ type: 'array', items })

/** Every listed property is required, unless named in "optional" */
export function object(properties: Record<string, Schema>, optional: string[] = []): Schema {
  const required = Object.keys(properties).filter((name) => !optional.includes(name))
  return { type: 'object', properties, ...(required.length > 0 ? { required } : {}) }
}

const id: Schema = { type: 'integer', example: 1 }
const dateTime: Schema = {
  type: 'string',
  format: 'date-time',
  example: '2026-01-31T14:30:00.000Z',
}
const nullableDateTime: Schema = { type: ['string', 'null'], format: 'date-time' }
const reais = (example: number): Schema => ({
  type: 'number',
  description: 'Valor em reais, com até duas casas decimais',
  example,
})
const cents = (example: number): Schema => ({
  type: 'integer',
  description: 'O mesmo valor em centavos inteiros, próprio para cálculos',
  example,
})
const name: Schema = { type: 'string', minLength: 2, maxLength: 120 }
const nullableName: Schema = { ...name, type: ['string', 'null'] }
const email: Schema = { type: 'string', format: 'email', maxLength: 254 }
const nullableEmail: Schema = { ...email, type: ['string', 'null'] }
const newPassword: Schema = {
  type: 'string',
  format: 'password',
  minLength: 8,
  maxLength: 128,
}
const phone: Schema = {
  type: 'string',
  description: 'De 8 a 15 dígitos, com separadores e código de país opcionais',
  example: '(11) 90000-0001',
}
const price: Schema = { ...reais(32.9), minimum: 0.01, maximum: MAX_PRICE }
const description: Schema = { type: ['string', 'null'], maxLength: 1000 }
const note: Schema = { type: ['string', 'null'], maxLength: 500 }
const role: Schema = { type: 'string', enum: [...USER_ROLES] }
const status: Schema = { type: 'string', enum: [...ORDER_STATUSES] }
const boolean: Schema = { type: 'boolean' }
const count: Schema = { type: 'integer', minimum: 0 }

const orderIndicators = {
  orders: object({
    total: count,
    ...Object.fromEntries(ORDER_STATUSES.map((value) => [value, count])),
  }),
  sales: {
    ...object({ total: reais(1234.5), totalCents: cents(123450) }),
    description: 'Soma dos pedidos finalizados',
  },
}

export const schemas: Record<string, Schema> = {
  Error: object({
    error: object({
      code: { type: 'string', example: 'VALIDATION_ERROR' },
      message: { type: 'string', example: 'Dados inválidos' },
      details: {
        type: 'array',
        items: {},
        description: 'Em erros de validação: { field, rule, message }',
      },
    }),
  }),
  PaginationMeta: object({
    total: { type: 'integer', example: 100 },
    perPage: { type: 'integer', example: 10 },
    currentPage: { type: 'integer', example: 1 },
    lastPage: { type: 'integer', example: 10 },
  }),

  User: object({
    id,
    fullName: nullableName,
    email,
    role,
    isActive: boolean,
    initials: { type: 'string', example: 'MS' },
    createdAt: dateTime,
    updatedAt: nullableDateTime,
  }),
  AuthenticatedUser: object({
    user: ref('User'),
    token: { type: 'string', example: 'oat_MQ.c2VjcmV0' },
    expiresAt: dateTime,
  }),
  Session: object({
    id,
    current: { ...boolean, description: 'Se é a sessão usada nesta requisição' },
    createdAt: dateTime,
    lastUsedAt: nullableDateTime,
    expiresAt: nullableDateTime,
  }),
  Client: object({
    id,
    name,
    phone,
    email: nullableEmail,
    archivedAt: nullableDateTime,
    createdAt: dateTime,
    updatedAt: nullableDateTime,
  }),
  Product: object({
    id,
    name,
    description,
    price: reais(32.9),
    priceCents: cents(3290),
    isActive: boolean,
    archivedAt: nullableDateTime,
    createdAt: dateTime,
    updatedAt: nullableDateTime,
  }),
  OrderItem: object({
    id,
    orderId: id,
    productId: id,
    productName: { ...name, description: 'Nome no momento da compra' },
    quantity: { type: 'integer', example: 2 },
    unitPrice: { ...reais(32.9), description: 'Preço em reais no momento da compra' },
    unitPriceCents: cents(3290),
    total: reais(65.8),
    totalCents: cents(6580),
    product: ref('Product'),
  }),
  Order: object({
    id,
    clientId: id,
    status,
    allowedTransitions: {
      ...arrayOf(status),
      description: 'Status para os quais o pedido pode ir agora',
      example: ['preparing', 'cancelled'],
    },
    total: reais(65.8),
    totalCents: cents(6580),
    createdAt: dateTime,
    updatedAt: nullableDateTime,
    client: ref('Client'),
    items: arrayOf(ref('OrderItem')),
  }),
  OrderStatusHistory: object({
    id,
    orderId: id,
    fromStatus: {
      type: ['string', 'null'],
      enum: [...ORDER_STATUSES, null],
      description: 'Nulo no registro da criação',
    },
    toStatus: status,
    note,
    createdAt: dateTime,
    user: {
      ...object({ id, fullName: nullableName, email }),
      type: ['object', 'null'],
    },
  }),
  DashboardSummary: object({
    clients: object({ total: count }),
    products: object({ active: count }),
    ...orderIndicators,
    period: {
      ...object({ from: nullableDateTime, until: nullableDateTime, ...orderIndicators }),
      type: ['object', 'null'],
      description: 'Os mesmos indicadores para o período filtrado. Nulo sem filtro',
    },
  }),

  SignupInput: object({
    fullName: nullableName,
    email,
    password: newPassword,
    passwordConfirmation: newPassword,
  }),
  LoginInput: object({ email, password: { type: 'string', format: 'password' } }),
  ForgotPasswordInput: object({ email }),
  ResetPasswordInput: object({
    token: { type: 'string' },
    password: newPassword,
    passwordConfirmation: newPassword,
  }),
  UpdateProfileInput: object(
    {
      fullName: nullableName,
      email,
      currentPassword: {
        type: 'string',
        format: 'password',
        description: 'Obrigatória ao alterar o email',
      },
    },
    ['fullName', 'email', 'currentPassword']
  ),
  ChangePasswordInput: object({
    currentPassword: { type: 'string', format: 'password' },
    password: newPassword,
    passwordConfirmation: newPassword,
  }),
  CreateUserInput: object({ fullName: nullableName, email, password: newPassword, role }, [
    'fullName',
  ]),
  PatchUserInput: object(
    { fullName: nullableName, email, password: newPassword, role, isActive: boolean },
    ['fullName', 'email', 'password', 'role', 'isActive']
  ),
  ClientInput: object({ name, phone, email: nullableEmail }, ['email']),
  PatchClientInput: object({ name, phone, email: nullableEmail }, ['name', 'phone', 'email']),
  CreateProductInput: object({ name, price, description, isActive: boolean }, [
    'description',
    'isActive',
  ]),
  UpdateProductInput: object({ name, price, description, isActive: boolean }, ['description']),
  PatchProductInput: object({ name, price, description, isActive: boolean }, [
    'name',
    'price',
    'description',
    'isActive',
  ]),
  ProductStatusInput: object({ isActive: boolean }),
  CreateOrderInput: object(
    {
      clientId: id,
      items: {
        ...arrayOf(
          object({ productId: id, quantity: { type: 'integer', minimum: 1, maximum: 10_000 } })
        ),
        minItems: 1,
        maxItems: 100,
        description: 'Cada produto pode aparecer uma única vez. Preços enviados são ignorados',
      },
      note: { ...note, description: 'Observação gravada no histórico' },
    },
    ['note']
  ),
  OrderStatusInput: object({ status, note }, ['note']),
}
