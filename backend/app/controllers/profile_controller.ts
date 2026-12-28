import type User from '#models/user'
import UserTransformer from '#transformers/user_transformer'
import { changePasswordValidator, updateProfileValidator } from '#validators/user'
import { ApiException } from '#exceptions/api_exception'
import type { HttpContext } from '@adonisjs/core/http'

export default class ProfileController {
  async show({ auth, serialize }: HttpContext) {
    return serialize(UserTransformer.transform(auth.getUserOrFail()))
  }

  async update({ auth, request, serialize }: HttpContext) {
    const { currentPassword, ...changes } = await request.validateUsing(updateProfileValidator)
    const user = auth.getUserOrFail()

    /** The email recovers the account, so a stolen token must not change it */
    if (changes.email) {
      await this.#confirmPassword(user, currentPassword!)
    }
    await user.merge(changes).save()

    return {
      ...(await serialize(UserTransformer.transform(user))),
      message: 'Perfil atualizado com sucesso',
    }
  }

  async updatePassword({ auth, request }: HttpContext) {
    const { currentPassword, password } = await request.validateUsing(changePasswordValidator)
    const user = auth.getUserOrFail()

    await this.#confirmPassword(user, currentPassword)
    await user.merge({ password }).save()
    await user.revokeAccessTokens({ except: user.currentAccessToken })

    return {
      data: null,
      message: 'Senha alterada com sucesso. As outras sessões foram encerradas',
    }
  }

  /** Not a 401, which API clients interpret as an expired session */
  async #confirmPassword(user: User, password: string) {
    if (!(await user.verifyPassword(password))) {
      throw new ApiException(422, 'INVALID_CURRENT_PASSWORD', 'A senha atual está incorreta', [
        {
          field: 'currentPassword',
          rule: 'currentPassword',
          message: 'A senha atual está incorreta',
        },
      ])
    }
  }
}
