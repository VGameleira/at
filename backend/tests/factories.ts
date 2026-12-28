import type { ApiResponse } from '@japa/api-client'
import Client from '#models/client'
import Product from '#models/product'
import User from '#models/user'
import OrderService from '#services/order_service'
import type { OrderStatus } from '#services/order_status'

/**
 * The generated types cannot tell apart routes that share the same path, so
 * bodies are inspected without them.
 */
export function bodyOf(response: ApiResponse): any {
  return response.body()
}

export const PASSWORD = 'senha-de-teste'

let sequence = 0
const next = () => ++sequence

export function createUser(attributes: Partial<User> = {}) {
  return User.create({
    fullName: 'Maria Silva',
    email: `user${next()}@example.com`,
    password: PASSWORD,
    role: 'OPERATOR',
    isActive: true,
    ...attributes,
  })
}

export function createAdmin(attributes: Partial<User> = {}) {
  return createUser({ role: 'ADMIN', ...attributes })
}

export function createClient(attributes: Partial<Client> = {}) {
  return Client.create({ name: `Cliente ${next()}`, phone: '(11) 90000-0001', ...attributes })
}

export function createProduct(attributes: Partial<Product> = {}) {
  return Product.create({
    name: `Produto ${next()}`,
    priceCents: 1000,
    isActive: true,
    ...attributes,
  })
}

const PATHS: Record<OrderStatus, OrderStatus[]> = {
  pending: [],
  preparing: ['preparing'],
  ready: ['preparing', 'ready'],
  finished: ['preparing', 'ready', 'finished'],
  cancelled: ['cancelled'],
}

/** Creates an order and walks it to the given status */
export async function createOrder(user: User, status: OrderStatus = 'pending', priceCents = 1000) {
  const service = new OrderService()
  const client = await createClient()
  const product = await createProduct({ priceCents })
  const order = await service.create(
    { clientId: client.id, items: [{ productId: product.id, quantity: 1 }] },
    user
  )
  for (const step of PATHS[status]) {
    await service.changeStatus(order.id, step, user)
  }
  return order.refresh()
}
