import db from '@adonisjs/lucid/services/db'
import { ApiException } from '#exceptions/api_exception'
import Client from '#models/client'
import Order from '#models/order'
import OrderStatusHistory from '#models/order_status_history'
import Product from '#models/product'
import type User from '#models/user'
import { allowedTransitions, canTransition, type OrderStatus } from '#services/order_status'

export type CreateOrderInput = {
  clientId: number
  items: { productId: number; quantity: number }[]
  note?: string | null
}

export default class OrderService {
  /**
   * Creates the order, its items and the first history entry atomically.
   * Prices always come from the database.
   */
  async create(input: CreateOrderInput, user: User): Promise<Order> {
    return db.transaction(async (client) => {
      await this.#assertClientCanOrder(input.clientId, { client })
      const products = await this.#findSellableProducts(
        input.items.map((item) => item.productId),
        { client }
      )

      const items = input.items.map(({ productId, quantity }) => {
        const product = products.get(productId)!
        return {
          productId,
          productName: product.name,
          quantity,
          unitPriceCents: product.priceCents,
          totalCents: product.priceCents * quantity,
        }
      })

      const order = await Order.create(
        {
          clientId: input.clientId,
          status: 'pending',
          totalCents: items.reduce((sum, item) => sum + item.totalCents, 0),
        },
        { client }
      )
      await order.related('items').createMany(items)
      await OrderStatusHistory.create(
        {
          orderId: order.id,
          userId: user.id,
          fromStatus: null,
          toStatus: order.status,
          note: input.note ?? null,
        },
        { client }
      )

      return order
    })
  }

  /**
   * Moves the order through the state machine and records who did it. The row
   * is locked (a no-op on SQLite, where writers are already serialized) so that
   * concurrent changes are validated one after the other.
   */
  async changeStatus(
    orderId: number,
    status: OrderStatus,
    user: User,
    note?: string | null
  ): Promise<Order> {
    return db.transaction(async (client) => {
      const order = await Order.query({ client }).where('id', orderId).forUpdate().firstOrFail()
      const previousStatus = order.status

      if (!canTransition(previousStatus, status)) {
        throw new ApiException(
          409,
          'INVALID_STATUS_TRANSITION',
          `O pedido não pode passar de "${previousStatus}" para "${status}"`,
          [{ from: previousStatus, to: status, allowed: allowedTransitions(previousStatus) }]
        )
      }

      await order.merge({ status }).save()
      await OrderStatusHistory.create(
        {
          orderId: order.id,
          userId: user.id,
          fromStatus: previousStatus,
          toStatus: status,
          note: note ?? null,
        },
        { client }
      )

      return order
    })
  }

  async #assertClientCanOrder(id: number, options: Parameters<typeof Client.find>[1]) {
    const client = await Client.find(id, options)
    if (!client) {
      throw new ApiException(404, 'CLIENT_NOT_FOUND', 'Cliente não encontrado', [{ clientId: id }])
    }
    if (client.archivedAt) {
      throw new ApiException(409, 'CLIENT_ARCHIVED', 'O cliente está arquivado', [{ clientId: id }])
    }
  }

  async #findSellableProducts(ids: number[], options: Parameters<typeof Product.query>[0]) {
    const products = await Product.query(options).whereIn('id', ids)
    const productsById = new Map(products.map((product) => [product.id, product]))

    const missing = ids.filter((id) => !productsById.has(id))
    if (missing.length > 0) {
      throw new ApiException(
        404,
        'PRODUCT_NOT_FOUND',
        'Um ou mais produtos não foram encontrados',
        missing.map((productId) => ({ productId }))
      )
    }

    const unavailable = products.filter((product) => !product.isActive || product.archivedAt)
    if (unavailable.length > 0) {
      throw new ApiException(
        409,
        'PRODUCT_INACTIVE',
        'Um ou mais produtos estão inativos',
        unavailable.map((product) => ({ productId: product.id, name: product.name }))
      )
    }

    return productsById
  }
}
