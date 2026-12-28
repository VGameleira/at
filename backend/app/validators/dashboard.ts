import vine from '@vinejs/vine'
import { periodFilters } from '#validators/shared'

export const dashboardValidator = vine.create(periodFilters())
