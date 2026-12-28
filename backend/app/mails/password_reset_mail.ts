import env from '#start/env'
import { BaseMail } from '@adonisjs/mail'

export default class PasswordResetMail extends BaseMail {
  subject = 'Redefinição de senha'

  constructor(
    private recipient: string,
    private token: string,
    private ttlInMinutes: number
  ) {
    super()
  }

  prepare() {
    const url = new URL(env.get('PASSWORD_RESET_URL')!)
    url.searchParams.set('token', this.token)

    this.message
      .to(this.recipient)
      .text(
        [
          'Recebemos um pedido para redefinir a sua senha.',
          `Acesse o link abaixo em até ${this.ttlInMinutes} minutos:`,
          url.href,
          'Se não foi você, ignore este email. Sua senha continua a mesma.',
        ].join('\n\n')
      )
  }
}
