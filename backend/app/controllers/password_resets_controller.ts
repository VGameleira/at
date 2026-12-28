import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import limiter from '@adonisjs/limiter/services/main'
import { isPasswordRecoveryConfigured } from '#config/mail'
import { ApiException } from '#exceptions/api_exception'
import PasswordResetService from '#services/password_reset_service'
import { forgotPasswordValidator, resetPasswordValidator } from '#validators/user'

@inject()
export default class PasswordResetsController {
  constructor(private passwordResets: PasswordResetService) {}

  async store({ request, response }: HttpContext) {
    const { email } = await request.validateUsing(forgotPasswordValidator)

    if (!isPasswordRecoveryConfigured) {
      throw new ApiException(
        503,
        'PASSWORD_RECOVERY_UNAVAILABLE',
        'A recuperação de senha não está disponível. Contate um administrador'
      )
    }

    /** Beyond the limit the request is ignored, to avoid flooding an inbox */
    await limiter
      .use({ requests: 3, duration: '1 hour' })
      .attempt(`password_reset_${email}`, () => this.passwordResets.request(email))

    response.status(202)
    return {
      data: null,
      message: 'Se o email estiver cadastrado, você receberá um link para redefinir a senha',
    }
  }

  async update({ request }: HttpContext) {
    const { token, password } = await request.validateUsing(resetPasswordValidator)
    await this.passwordResets.reset(token, password)

    return { data: null, message: 'Senha redefinida com sucesso' }
  }
}
