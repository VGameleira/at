import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { ApiException } from '#exceptions/api_exception'
import { hasPermission, type Permission } from '#policies/permissions'

/**
 * Denies access to users whose role lacks the given permission. Must run after
 * the auth middleware.
 */
export default class PermissionMiddleware {
  handle(ctx: HttpContext, next: NextFn, permission: Permission) {
    if (!hasPermission(ctx.auth.getUserOrFail().role, permission)) {
      throw new ApiException(403, 'FORBIDDEN', 'Você não tem permissão para realizar esta operação')
    }
    return next()
  }
}
