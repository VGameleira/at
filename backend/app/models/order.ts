import { OrderSchema } from '#database/schema'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Client from '#models/client'
import OrderItem from '#models/order_item'
import OrderStatusHistory from '#models/order_status_history'

export default class Order extends OrderSchema {
  @belongsTo(() => Client)
  declare client: BelongsTo<typeof Client>

  @hasMany(() => OrderItem)
  declare items: HasMany<typeof OrderItem>

  @hasMany(() => OrderStatusHistory)
  declare statusHistory: HasMany<typeof OrderStatusHistory>
}
