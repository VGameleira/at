import db from '@adonisjs/lucid/services/db'
import type { DatabaseQueryBuilderContract } from '@adonisjs/lucid/types/querybuilder'
import { fromCents } from '#services/money'
import { ORDER_STATUSES, type OrderStatus } from '#services/order_status'
import { whereCreatedIn, type Period } from '#services/period'

export type OrderIndicators = {
  orders: { total: number } & Record<OrderStatus, number>
  sales: { total: number; totalCents: number }
}

export default class DashboardService {
  /**
   * The general indicators cover the whole history. When a period is given,
   * the same order indicators are also calculated for it.
   */
  async summary(period: Period) {
    const hasPeriod = Boolean(period.from || period.until)

    return {
      clients: { total: await this.#count(db.from('clients').whereNull('archived_at')) },
      products: {
        active: await this.#count(
          db.from('products').where('is_active', true).whereNull('archived_at')
        ),
      },
      ...(await this.#orderIndicators({})),
      period: hasPeriod
        ? {
            /** Boundaries in UTC, "until" being exclusive */
            from: period.from?.toISO() ?? null,
            until: period.until?.toISO() ?? null,
            ...(await this.#orderIndicators(period)),
          }
        : null,
    }
  }

  async #count(query: DatabaseQueryBuilderContract<any>): Promise<number> {
    const [row] = await query.count('* as total')
    return Number(row.total)
  }

  /**
   * Only finished orders count as sales: the others may still be cancelled.
   */
  async #orderIndicators(period: Period): Promise<OrderIndicators> {
    const query = db
      .from('orders')
      .select('status')
      .count('* as amount')
      .sum('total_cents as total_cents')
      .groupBy('status')
    whereCreatedIn(query, period)

    const rows: { status: OrderStatus; amount: number; total_cents: number }[] = await query
    const byStatus = new Map(rows.map((row) => [row.status, row]))
    const amounts = ORDER_STATUSES.map((status) => [
      status,
      Number(byStatus.get(status)?.amount ?? 0),
    ])
    const totalCents = Number(byStatus.get('finished')?.total_cents ?? 0)

    return {
      orders: {
        total: rows.reduce((sum, row) => sum + Number(row.amount), 0),
        ...(Object.fromEntries(amounts) as Record<OrderStatus, number>),
      },
      sales: { total: fromCents(totalCents), totalCents },
    }
  }
}
