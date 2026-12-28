import vine from '@vinejs/vine'
import { email, listFilters } from '#validators/shared'

const name = () => vine.string().trim().minLength(2).maxLength(120)

/**
 * Digits with the usual separators and an optional country code: 8 to 15
 * digits, the upper limit being the one from E.164.
 */
const phone = () =>
  vine
    .string()
    .trim()
    .maxLength(30)
    .regex(/^\+?(?:[\s().-]*\d){8,15}$/)

export const createClientValidator = vine.create({
  name: name(),
  phone: phone(),
  email: email().nullable().optional(),
})

export const updateClientValidator = createClientValidator

export const patchClientValidator = vine.create({
  name: name().optional(),
  phone: phone().optional(),
  email: email().nullable().optional(),
})

export const listClientsValidator = vine.create({
  ...listFilters(['id', 'name', 'email', 'createdAt'], { sortBy: 'name', sortOrder: 'asc' }),
  archived: vine.boolean().optional(),
})
