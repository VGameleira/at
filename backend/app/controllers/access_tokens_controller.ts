import User from '#models/user'
import { ApiException } from '#exceptions/api_exception'
import { loginValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import limiter from '@adonisjs/limiter/services/main'
import UserTransformer from '#transformers/user_transformer'

export default class AccessTokensController {
  async store({ request, serialize }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)

    /**
     * Failures are counted per IP and account. Using the account alone would
     * let anyone lock other people out.
     */
    const failures = limiter.use({
      requests: 5,
      duration: '15 minutes',
      blockDuration: '15 minutes',
    })
    const [throttled, user] = await failures.penalize(`login_${request.ip()}_${email}`, () =>
      User.verifyCredentials(email, password)
    )
    if (throttled) throw throttled

    /** Checked after the password, so that it reveals nothing to strangers */
    if (!user.isActive) {
      throw new ApiException(403, 'ACCOUNT_DISABLED', 'Esta conta está desativada')
    }

    const token = await User.accessTokens.create(user)

    return {
      ...(await serialize({
        user: UserTransformer.transform(user),
        token: token.value!.release(),
        expiresAt: token.expiresAt!.toISOString(),
      })),
      message: 'Login realizado com sucesso',
    }
  }

  async destroy({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    if (user.currentAccessToken) {
      await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    }

    return { data: null, message: 'Logout realizado com sucesso' }
  }
}
