import { BaseCommand, flags } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'

export default class CreateAdmin extends BaseCommand {
  static commandName = 'create:admin'
  static description = 'Create an administrator, or promote an existing user'
  static options: CommandOptions = { startApp: true }
  static help = [
    'The password is asked interactively. In non-interactive environments,',
    'define it with the ADMIN_PASSWORD environment variable.',
  ]

  @flags.string({ description: 'Email of the administrator' })
  declare email?: string

  @flags.string({ description: 'Full name of the administrator' })
  declare name?: string

  async run() {
    const { default: User } = await import('#models/user')
    const { createUserValidator } = await import('#validators/user')
    const { default: vine } = await import('@vinejs/vine')
    const { email: emailSchema } = await import('#validators/shared')

    const emailInput = this.email ?? (await this.prompt.ask('Email'))
    const [emailError, parsed] = await vine
      .create({ email: emailSchema() })
      .tryValidate({ email: emailInput })
    if (emailError) return this.#fail('Invalid email')

    const existing = await User.findBy('email', parsed.email)
    if (existing) {
      await existing.merge({ role: 'ADMIN', isActive: true }).save()
      this.logger.success(`${existing.email} is now an administrator. The password was not changed`)
      return
    }

    /** Never accepted as a flag, which would leak it to the shell history */
    const password = process.env.ADMIN_PASSWORD ?? (await this.prompt.secure('Password'))
    const [error, payload] = await createUserValidator.tryValidate({
      email: parsed.email,
      fullName: this.name ?? null,
      password,
      role: 'ADMIN',
    })
    if (error) {
      return this.#fail(
        error.messages.map(({ message }: { message: string }) => message).join('. ')
      )
    }

    await User.create({ ...payload, isActive: true })
    this.logger.success(`Administrator ${payload.email} created`)
  }

  #fail(message: string) {
    this.logger.error(message)
    this.exitCode = 1
  }
}
