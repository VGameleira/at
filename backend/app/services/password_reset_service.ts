import { createHash, randomBytes } from 'node:crypto'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import mail from '@adonisjs/mail/services/main'
import { ApiException } from '#exceptions/api_exception'
import PasswordResetMail from '#mails/password_reset_mail'
import PasswordResetToken from '#models/password_reset_token'
import User from '#models/user'

const TOKEN_TTL_IN_MINUTES = 60

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

export default class PasswordResetService {
  /**
   * Emails a single-use link. Unknown and inactive accounts are ignored in
   * silence, so that the endpoint does not reveal who is registered.
   */
  async request(email: string): Promise<void> {
    const user = await User.query().where({ email, isActive: true }).first()
    if (!user) return

    const token = randomBytes(32).toString('hex')
    await PasswordResetToken.updateOrCreate(
      { userId: user.id },
      {
        tokenHash: hashToken(token),
        expiresAt: DateTime.now().plus({ minutes: TOKEN_TTL_IN_MINUTES }),
      }
    )
    await mail.sendLater(new PasswordResetMail(user.email, token, TOKEN_TTL_IN_MINUTES))
  }

  /**
   * Sets the new password, consumes the token and ends every session.
   */
  async reset(token: string, password: string): Promise<void> {
    await db.transaction(async (client) => {
      const resetToken = await PasswordResetToken.query({ client })
        .where('token_hash', hashToken(token))
        .forUpdate()
        .first()
      const user = resetToken && (await User.find(resetToken.userId, { client }))

      if (!user?.isActive || resetToken!.expiresAt <= DateTime.now()) {
        throw new ApiException(400, 'INVALID_RESET_TOKEN', 'O link é inválido ou expirou')
      }

      await resetToken!.delete()
      await user.merge({ password }).save()
      await user.revokeAccessTokens({ client })
    })
  }
}
