import type Client from '#models/client'
import { BaseTransformer } from '@adonisjs/core/transformers'

export default class ClientTransformer extends BaseTransformer<Client> {
  toObject() {
    return {
      ...this.pick(this.resource, ['id', 'name', 'phone']),
      email: this.resource.email ?? null,
      archivedAt: this.resource.archivedAt ?? null,
      createdAt: this.resource.createdAt,
      updatedAt: this.resource.updatedAt,
    }
  }
}
