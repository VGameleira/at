import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import mail from '@adonisjs/mail/services/main'
import User from '#models/user'
import PasswordResetMail from '#mails/password_reset_mail'
import PasswordResetToken from '#models/password_reset_token'
import { createUser, PASSWORD } from '#tests/factories'

const NEW_PASSWORD = {
  password: 'nova-senha-longa',
  passwordConfirmation: 'nova-senha-longa',
}

test.group('Password reset', (group) => {
  group.each.teardown(() => mail.restore())

  /** Requests the link and reads the token from the email */
  async function requestToken(client: any, email: string): Promise<string> {
    const { mails } = mail.fake()
    const response = await client.post('/api/v1/auth/forgot-password').json({ email })
    response.assertStatus(202)

    let token = ''
    mails.assertQueued(PasswordResetMail, ({ message }) => {
      token = /token=([0-9a-f]{64})/.exec(message.toJSON().message.text as string)![1]
      return message.hasTo(email)
    })
    return token
  }

  test('changes the password, once, and ends the sessions', async ({ client, assert }) => {
    const user = await createUser()
    await User.accessTokens.create(user)
    const token = await requestToken(client, user.email)

    const reset = () => client.post('/api/v1/auth/reset-password').json({ token, ...NEW_PASSWORD })
    const first = await reset()
    first.assertStatus(200)
    const second = await reset()
    second.assertStatus(400)
    second.assertBodyContains({ error: { code: 'INVALID_RESET_TOKEN' } })

    assert.lengthOf(await User.accessTokens.all(user), 0)
    const login = await client
      .post('/api/v1/auth/login')
      .json({ email: user.email, password: NEW_PASSWORD.password })
    login.assertStatus(200)
  })

  test('stores only the hash of the token', async ({ client, assert }) => {
    const { email } = await createUser()
    const token = await requestToken(client, email)
    const stored = await PasswordResetToken.firstOrFail()
    assert.notEqual(stored.tokenHash, token)
  })

  test('rejects an expired token', async ({ client }) => {
    const user = await createUser()
    const token = await requestToken(client, user.email)
    await PasswordResetToken.query().update({
      expires_at: DateTime.now().minus({ minutes: 1 }).toFormat('yyyy-MM-dd HH:mm:ss'),
    })

    const response = await client
      .post('/api/v1/auth/reset-password')
      .json({ token, ...NEW_PASSWORD })
    response.assertStatus(400)
    const login = await client
      .post('/api/v1/auth/login')
      .json({ email: user.email, password: PASSWORD })
    login.assertStatus(200)
  })

  test('does not reveal unknown emails', async ({ client }) => {
    const { mails } = mail.fake()
    const response = await client
      .post('/api/v1/auth/forgot-password')
      .json({ email: 'ninguem@example.com' })
    response.assertStatus(202)
    mails.assertNoneQueued()
  })
})
