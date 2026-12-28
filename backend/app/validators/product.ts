import vine from '@vinejs/vine'
import { MAX_PRICE } from '#services/money'
import { listFilters } from '#validators/shared'

const name = () => vine.string().trim().minLength(2).maxLength(120)
const price = () => vine.number().min(0.01).max(MAX_PRICE).decimal([0, 2])
const description = () => vine.string().trim().maxLength(1000).nullable().optional()

export const createProductValidator = vine.create({
  name: name(),
  price: price(),
  description: description(),
  isActive: vine.boolean().optional(),
})

export const updateProductValidator = vine.create({
  name: name(),
  price: price(),
  description: description(),
  isActive: vine.boolean(),
})

export const patchProductValidator = vine.create({
  name: name().optional(),
  price: price().optional(),
  description: description(),
  isActive: vine.boolean().optional(),
})

export const updateProductStatusValidator = vine.create({
  isActive: vine.boolean(),
})

export const listProductsValidator = vine.create({
  ...listFilters(['id', 'name', 'price', 'createdAt'], { sortBy: 'name', sortOrder: 'asc' }),
  status: vine.enum(['active', 'inactive']).optional(),
  archived: vine.boolean().optional(),
})
