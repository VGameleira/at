import User from '#models/user'
import { ApiException } from '#exceptions/api_exception'
import type { HttpContext } from '@adonisjs/core/http'

export default class SessionsController {
  async index({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    const tokens = await User.accessTokens.all(user)

    return {
      data: tokens
        .filter((token) => !token.isExpired())
        .map((token) => ({
          id: Number(token.identifier),
          current: token.identifier === user.currentAccessToken?.identifier,
          createdAt: token.createdAt.toISOString(),
          lastUsedAt: token.lastUsedAt?.toISOString() ?? null,
          expiresAt: token.expiresAt?.toISOString() ?? null,
        })),
    }
  }

  async destroy({ auth, params, response }: HttpContext) {
    const deleted = await User.accessTokens.delete(auth.getUserOrFail(), params.id)
    if (!deleted) {
      throw new ApiException(404, 'NOT_FOUND', 'Recurso não encontrado')
    }
    return response.noContent()
  }

  /** Ends every session, including the current one */
  async destroyAll({ auth, response }: HttpContext) {
    await auth.getUserOrFail().revokeAccessTokens()
    return response.noContent()
  }
}
