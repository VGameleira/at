import type OrderItem from '#models/order_item'
import { BaseTransformer } from '@adonisjs/core/transformers'
import { fromCents } from '#services/money'
import ProductTransformer from '#transformers/product_transformer'

export default class OrderItemTransformer extends BaseTransformer<OrderItem> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'orderId', 'productId', 'productName', 'quantity']),
      unitPrice: fromCents(this.resource.unitPriceCents),
      unitPriceCents: this.resource.unitPriceCents,
      total: fromCents(this.resource.totalCents),
      totalCents: this.resource.totalCents,
      product: ProductTransformer.transform(this.whenLoaded(this.resource.product)),
    }
  }
}
