import env from '#start/env'
import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import db from '@adonisjs/lucid/services/db'
import { compose } from '@adonisjs/core/helpers'
import { column } from '@adonisjs/lucid/orm'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import type { QueryClientContract } from '@adonisjs/lucid/types/database'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  static accessTokens = DbAccessTokensProvider.forModel(User, {
    expiresIn: env.get('ACCESS_TOKEN_TTL', '12 hours'),
  })
  declare currentAccessToken?: AccessToken

  /** SQLite returns booleans as 0 and 1 */
  @column({ consume: Boolean })
  declare isActive: boolean

  get initials() {
    const [first, last] = this.fullName ? this.fullName.split(' ') : this.email.split('@')
    if (first && last) {
      return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
    }
    return `${first.slice(0, 2)}`.toUpperCase()
  }

  /**
   * Ends the sessions of the user, optionally keeping one of them. Accepts a
   * transaction because SQLite has a single connection.
   */
  async revokeAccessTokens(
    options: { except?: AccessToken; client?: QueryClientContract } = {}
  ): Promise<void> {
    const query = (options.client ?? db).from('auth_access_tokens').where('tokenable_id', this.id)
    if (options.except) {
      query.whereNot('id', options.except.identifier as number)
    }
    await query.delete()
  }
}
