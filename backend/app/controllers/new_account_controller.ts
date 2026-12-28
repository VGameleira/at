import env from '#start/env'
import User from '#models/user'
import { ApiException } from '#exceptions/api_exception'
import app from '@adonisjs/core/services/app'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'

export default class NewAccountController {
  async store({ request, response, serialize }: HttpContext) {
    /**
     * Operators can read customer data, hence open registration must be an
     * explicit choice in production.
     */
    if (!env.get('SIGNUP_ENABLED', !app.inProduction)) {
      throw new ApiException(403, 'SIGNUP_DISABLED', 'O cadastro público está desabilitado')
    }

    const { fullName, email, password } = await request.validateUsing(signupValidator)

    /** The role is fixed: only an administrator can promote a user */
    const user = await User.create({
      fullName,
      email,
      password,
      role: 'OPERATOR',
      isActive: true,
    })
    const token = await User.accessTokens.create(user)

    response.status(201)
    return {
      ...(await serialize({
        user: UserTransformer.transform(user),
        token: token.value!.release(),
        expiresAt: token.expiresAt!.toISOString(),
      })),
      message: 'Conta criada com sucesso',
    }
  }
}
