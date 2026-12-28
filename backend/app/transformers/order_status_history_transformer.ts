import type OrderStatusHistory from '#models/order_status_history'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class OrderStatusHistoryTransformer extends BaseTransformer<OrderStatusHistory> {
  toObject() {
    const { user } = this.resource

    return {
      ...this.pick(this.resource, ['id', 'orderId', 'fromStatus', 'toStatus', 'note', 'createdAt']),
      user: user ? { id: user.id, fullName: user.fullName, email: user.email } : null,
    }
  }
}
