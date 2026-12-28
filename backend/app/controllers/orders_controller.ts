import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import Order from '#models/order'
import OrderStatusHistory from '#models/order_status_history'
import OrderService from '#services/order_service'
import { resolvePeriod, whereCreatedIn } from '#services/period'
import { likePattern } from '#services/search'
import OrderStatusHistoryTransformer from '#transformers/order_status_history_transformer'
import OrderTransformer from '#transformers/order_transformer'
import {
  createOrderValidator,
  listOrdersValidator,
  updateOrderStatusValidator,
} from '#validators/order'

@inject()
export default class OrdersController {
  constructor(private orders: OrderService) {}

  async index({ request, serializePage }: HttpContext) {
    const filters = await request.validateUsing(listOrdersValidator)
    const query = Order.query()
      .preload('client')
      .preload('items', (items) => items.preload('product'))

    if (filters.status) query.where('status', filters.status)
    if (filters.clientId) query.where('client_id', filters.clientId)
    whereCreatedIn(query, resolvePeriod(filters))

    if (filters.search) {
      const search = filters.search
      query.where((group) => {
        group.whereHas('client', (client) => {
          client.whereRaw(`name LIKE ? ESCAPE '\\'`, [likePattern(search)])
        })
        if (/^\d+$/.test(search)) group.orWhere('id', Number(search))
      })
    }

    const page = await query
      .orderBy(filters.sortBy === 'total' ? 'totalCents' : filters.sortBy, filters.sortOrder)
      .orderBy('id', filters.sortOrder)
      .paginate(filters.page, filters.limit)

    return serializePage(OrderTransformer.paginate(page.all(), page.getMeta()))
  }

  async show({ params, serialize }: HttpContext) {
    const order = await Order.findOrFail(params.id)
    return serialize(await this.#transform(order))
  }

  async store({ auth, request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createOrderValidator)
    const order = await this.orders.create(payload, auth.getUserOrFail())

    response.status(201)
    return {
      ...(await serialize(await this.#transform(order))),
      message: 'Pedido criado com sucesso',
    }
  }

  async updateStatus({ auth, params, request, serialize }: HttpContext) {
    const { status, note } = await request.validateUsing(updateOrderStatusValidator)
    const order = await this.orders.changeStatus(params.id, status, auth.getUserOrFail(), note)

    return {
      ...(await serialize(await this.#transform(order))),
      message: 'Status do pedido atualizado com sucesso',
    }
  }

  async history({ params, serialize }: HttpContext) {
    const order = await Order.findOrFail(params.id)
    const history = await OrderStatusHistory.query()
      .where('order_id', order.id)
      .preload('user')
      .orderBy('id', 'asc')

    return serialize(OrderStatusHistoryTransformer.transform(history))
  }

  async #transform(order: Order) {
    await order.load((loader) => {
      loader.load('client').load('items', (items) => items.preload('product'))
    })
    return OrderTransformer.transform(order)
  }
}
