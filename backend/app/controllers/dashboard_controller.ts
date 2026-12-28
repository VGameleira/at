import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import DashboardService from '#services/dashboard_service'
import { resolvePeriod } from '#services/period'
import { dashboardValidator } from '#validators/dashboard'

@inject()
export default class DashboardController {
  constructor(private dashboard: DashboardService) {}

  async summary({ request }: HttpContext) {
    const filters = await request.validateUsing(dashboardValidator)
    return { data: await this.dashboard.summary(resolvePeriod(filters)) }
  }
}
