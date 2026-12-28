import type Product from '#models/product'
import { BaseTransformer } from '@adonisjs/core/transformers'
import { fromCents } from '#services/money'

export default class ProductTransformer extends BaseTransformer<Product> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'name']),
      description: this.resource.description ?? null,
      price: fromCents(this.resource.priceCents),
      priceCents: this.resource.priceCents,
      isActive: this.resource.isActive,
      archivedAt: this.resource.archivedAt ?? null,
      createdAt: this.resource.createdAt,
      updatedAt: this.resource.updatedAt,
    }
  }
}
