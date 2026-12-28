import vine from '@vinejs/vine'
import { ORDER_STATUSES } from '#services/order_status'
import { listFilters, periodFilters } from '#validators/shared'

const id = () => vine.number().positive().withoutDecimals()

/**
 * Prices are not part of the schema: whatever the client sends is discarded.
 * The limits keep the total far below the largest integer JavaScript can
 * represent exactly.
 */
export const createOrderValidator = vine.create({
  clientId: id(),
  items: vine
    .array(
      vine.object({
        productId: id(),
        quantity: vine.number().min(1).max(10_000).withoutDecimals(),
      })
    )
    .minLength(1)
    .maxLength(100)
    .distinct('productId'),
  note: vine.string().trim().maxLength(500).nullable().optional(),
})

export const updateOrderStatusValidator = vine.create({
  status: vine.enum(ORDER_STATUSES),
  note: vine.string().trim().maxLength(500).nullable().optional(),
})

export const listOrdersValidator = vine.create({
  ...listFilters(['id', 'createdAt', 'total', 'status'], {
    sortBy: 'createdAt',
    sortOrder: 'desc',
  }),
  ...periodFilters(),
  status: vine.enum(ORDER_STATUSES).optional(),
  clientId: id().optional(),
})
