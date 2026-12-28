import type Order from '#models/order'
import { BaseTransformer } from '@adonisjs/core/transformers'
import { fromCents } from '#services/money'
import { allowedTransitions } from '#services/order_status'
import ClientTransformer from '#transformers/client_transformer'
import OrderItemTransformer from '#transformers/order_item_transformer'

export default class OrderTransformer extends BaseTransformer<Order> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'clientId', 'status']),
      /** Spares API clients from duplicating the state machine */
      allowedTransitions: [...allowedTransitions(this.resource.status)],
      total: fromCents(this.resource.totalCents),
      totalCents: this.resource.totalCents,
      createdAt: this.resource.createdAt,
      updatedAt: this.resource.updatedAt,
      client: ClientTransformer.transform(this.whenLoaded(this.resource.client)),
      /** Nested one level deeper than the default, to include the product */
      items: OrderItemTransformer.transform(this.whenLoaded(this.resource.items))?.depth(2),
    }
  }
}
