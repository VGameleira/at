import env from '#start/env'
import { defineConfig, transports } from '@adonisjs/mail'

const username = env.get('SMTP_USERNAME')
const password = env.get('SMTP_PASSWORD')

/**
 * Email is optional and only used for password recovery. The feature is
 * disabled while these variables are missing.
 */
export const isPasswordRecoveryConfigured = Boolean(
  env.get('SMTP_HOST') && env.get('MAIL_FROM_ADDRESS') && env.get('PASSWORD_RESET_URL')
)

const mailConfig = defineConfig({
  default: 'smtp',

  from: {
    address: env.get('MAIL_FROM_ADDRESS', ''),
    name: env.get('MAIL_FROM_NAME', 'AT'),
  },

  mailers: {
    smtp: transports.smtp({
      host: env.get('SMTP_HOST', ''),
      port: env.get('SMTP_PORT', 587),
      ...(username && password ? { auth: { type: 'login', user: username, pass: password } } : {}),
    }),
  },
})

export default mailConfig

declare module '@adonisjs/mail/types' {
  export interface MailersList extends InferMailers<typeof mailConfig> {}
}
