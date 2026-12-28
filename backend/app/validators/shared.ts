import vine from '@vinejs/vine'
import { DateTime } from 'luxon'
import type { FieldContext } from '@vinejs/vine/types'

const DEFAULT_PER_PAGE = 10
const MAX_PER_PAGE = 100

/**
 * Accepts "2026-01-31" or a full ISO 8601 date and time. The value is kept as
 * text because both forms are interpreted differently (see services/period.ts).
 */
const isoDate = vine.createRule((value: unknown, _: undefined, field: FieldContext) => {
  if (typeof value === 'string' && !DateTime.fromISO(value).isValid) {
    field.report('O campo {{ field }} deve ser uma data ISO 8601 válida', 'isoDate', field)
  }
})

const dateFilter = () =>
  vine
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}(T\S+)?$/)
    .use(isoDate())
    .optional()

export const periodFilters = () => ({
  startDate: dateFilter(),
  endDate: dateFilter(),
})

/**
 * Query string parameters shared by all listings. Defaults are applied with
 * "parse", as "transform" does not run for missing values. The sortable columns form a
 * closed list, as column names cannot be bound as SQL parameters.
 */
export const listFilters = <const Column extends string>(
  sortableColumns: readonly Column[],
  defaults: { sortBy: NoInfer<Column>; sortOrder: 'asc' | 'desc' }
) => ({
  page: vine
    .number()
    .parse((value) => value ?? 1)
    .positive()
    .withoutDecimals()
    .max(1_000_000),
  limit: vine
    .number()
    .parse((value) => value ?? DEFAULT_PER_PAGE)
    .positive()
    .withoutDecimals()
    .max(MAX_PER_PAGE),
  search: vine.string().trim().maxLength(120).optional(),
  sortBy: vine.enum(sortableColumns).parse((value) => value ?? defaults.sortBy),
  sortOrder: vine.enum(['asc', 'desc'] as const).parse((value) => value ?? defaults.sortOrder),
})

export const email = () => vine.string().trim().email().maxLength(254).toLowerCase()
