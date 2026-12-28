import env from '#start/env'
import { DateTime } from 'luxon'
import type { ModelQueryBuilderContract, LucidModel } from '@adonisjs/lucid/types/model'
import type { DatabaseQueryBuilderContract } from '@adonisjs/lucid/types/querybuilder'
import { ApiException } from '#exceptions/api_exception'

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const SQL_FORMAT = 'yyyy-MM-dd HH:mm:ss'

export type Period = { from?: DateTime; until?: DateTime }

/**
 * Converts the startDate and endDate filters to an interval. A date without
 * time covers the whole day in the business timezone, including the end date.
 * The "until" boundary is always exclusive.
 */
export function resolvePeriod(
  filters: { startDate?: string; endDate?: string },
  zone = env.get('REPORT_TIMEZONE', 'America/Sao_Paulo')
): Period {
  const { startDate, endDate } = filters
  const from = startDate ? DateTime.fromISO(startDate, { zone }) : undefined
  let until = endDate ? DateTime.fromISO(endDate, { zone }) : undefined

  if (until) {
    until = DATE_ONLY.test(endDate!) ? until.plus({ days: 1 }) : until.plus({ seconds: 1 })
  }

  if (from && until && from >= until) {
    throw new ApiException(422, 'VALIDATION_ERROR', 'Dados inválidos', [
      {
        field: 'endDate',
        rule: 'afterOrEqual',
        message: 'A data final deve ser igual ou posterior à data inicial',
      },
    ])
  }

  return { from: from?.toUTC(), until: until?.toUTC() }
}

export function whereCreatedIn(
  query: ModelQueryBuilderContract<LucidModel, any> | DatabaseQueryBuilderContract<any>,
  { from, until }: Period
) {
  if (from) query.where('created_at', '>=', from.toFormat(SQL_FORMAT))
  if (until) query.where('created_at', '<', until.toFormat(SQL_FORMAT))
}
