import { ProductSchema } from '#database/schema'
import { column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import OrderItem from '#models/order_item'

export default class Product extends ProductSchema {
  /** SQLite returns booleans as 0 and 1 */
  @column({ consume: Boolean })
  declare isActive: boolean

  @hasMany(() => OrderItem)
  declare orderItems: HasMany<typeof OrderItem>
}
