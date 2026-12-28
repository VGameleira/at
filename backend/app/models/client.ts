import { ClientSchema } from '#database/schema'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Order from '#models/order'

export default class Client extends ClientSchema {
  @hasMany(() => Order)
  declare orders: HasMany<typeof Order>
}
