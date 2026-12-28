import { test } from '@japa/runner'
import User from '#models/user'
import db from '@adonisjs/lucid/services/db'
import { bodyOf, createAdmin, createUser, PASSWORD } from '#tests/factories'

const SIGNUP = {
  fullName: 'João Souza',
  email: 'joao@example.com',
  password: 'uma-senha-longa',
  passwordConfirmation: 'uma-senha-longa',
}

test.group('Auth | signup', () => {
  test('creates an operator and returns a working token', async ({ client, assert }) => {
    const response = await client.post('/api/v1/auth/signup').json(SIGNUP)

    response.assertStatus(201)
    const { data } = bodyOf(response)
    assert.equal(data.user.role, 'OPERATOR')
    assert.notProperty(data.user, 'password')

    const profile = await client.get('/api/v1/account/profile').bearerToken(data.token)
    profile.assertStatus(200)
  })

  test('stores the password hashed', async ({ client, assert }) => {
    await client.post('/api/v1/auth/signup').json(SIGNUP)
    const user = await User.findByOrFail('email', SIGNUP.email)
    assert.match(user.password, /^\$scrypt\$/)
  })

  test('ignores an attempt to choose the role', async ({ client, assert }) => {
    const response = await client
      .post('/api/v1/auth/signup')
      .json({ ...SIGNUP, role: 'ADMIN' } as typeof SIGNUP)
    response.assertStatus(201)
    const user = await User.findByOrFail('email', SIGNUP.email)
    assert.equal(user.role, 'OPERATOR')
  })

  test('rejects invalid data', async ({ client, assert }) => {
    const response = await client
      .post('/api/v1/auth/signup')
      .json({ ...SIGNUP, email: 'invalid', password: '123', passwordConfirmation: '456' })

    response.assertStatus(422)
    const { error } = bodyOf(response)
    assert.equal(error.code, 'VALIDATION_ERROR')
    assert.sameMembers(
      error.details.map((detail: { field: string }) => detail.field),
      ['email', 'password', 'passwordConfirmation']
    )
  })

  test('rejects an email in use, regardless of case', async ({ client }) => {
    await createUser({ email: SIGNUP.email })
    const response = await client
      .post('/api/v1/auth/signup')
      .json({ ...SIGNUP, email: 'JOAO@example.com' })
    response.assertStatus(409)
    response.assertBodyContains({ error: { code: 'EMAIL_ALREADY_IN_USE' } })
  })
})

test.group('Auth | login', () => {
  test('returns a token with an expiration date', async ({ client, assert }) => {
    const user = await createUser()
    const response = await client
      .post('/api/v1/auth/login')
      .json({ email: user.email.toUpperCase(), password: PASSWORD })

    response.assertStatus(200)
    const { data } = bodyOf(response)
    assert.equal(data.user.id, user.id)
    assert.isAbove(Date.parse(data.expiresAt), Date.now())
    assert.notInclude(response.text(), user.password)
  })

  test('answers the same for a wrong password and an unknown email', async ({ client, assert }) => {
    const user = await createUser()
    const wrong = await client
      .post('/api/v1/auth/login')
      .json({ email: user.email, password: 'errada' })
    const unknown = await client
      .post('/api/v1/auth/login')
      .json({ email: 'ninguem@example.com', password: 'errada' })

    wrong.assertStatus(401)
    unknown.assertStatus(401)
    assert.deepEqual(bodyOf(wrong), bodyOf(unknown))
  })

  test('blocks the account after repeated failures', async ({ client, assert }) => {
    const user = await createUser()
    const attempt = (password: string) =>
      client.post('/api/v1/auth/login').json({ email: user.email, password })

    for (let i = 0; i < 5; i++) {
      const failure = await attempt('errada')
      failure.assertStatus(401)
    }

    const response = await attempt(PASSWORD)
    response.assertStatus(429)
    response.assertBodyContains({ error: { code: 'TOO_MANY_REQUESTS' } })
    assert.exists(response.header('retry-after'))
  })

  test('limits the requests per IP address', async ({ client }) => {
    for (let i = 0; i < 20; i++) await client.post('/api/v1/auth/login').json({} as any)
    const response = await client.post('/api/v1/auth/login').json({} as any)
    response.assertStatus(429)
  })

  test('rejects a disabled account', async ({ client }) => {
    const user = await createUser({ isActive: false })
    const response = await client
      .post('/api/v1/auth/login')
      .json({ email: user.email, password: PASSWORD })
    response.assertStatus(403)
    response.assertBodyContains({ error: { code: 'ACCOUNT_DISABLED' } })
  })
})

test.group('Auth | tokens', () => {
  const login = async (client: any, user: User): Promise<string> => {
    const response = await client
      .post('/api/v1/auth/login')
      .json({ email: user.email, password: PASSWORD })
    return bodyOf(response).data.token
  }

  test('logout invalidates the token', async ({ client }) => {
    const token = await login(client, await createUser())
    const logout = await client.post('/api/v1/account/logout').bearerToken(token)
    logout.assertStatus(200)

    const response = await client.get('/api/v1/account/profile').bearerToken(token)
    response.assertStatus(401)
    response.assertBodyContains({ error: { code: 'UNAUTHENTICATED' } })
  })

  test('rejects an expired token', async ({ client }) => {
    const token = await login(client, await createUser())
    await db.from('auth_access_tokens').update({ expires_at: Date.now() - 1000 })
    const response = await client.get('/api/v1/account/profile').bearerToken(token)
    response.assertStatus(401)
  })

  test('lists the sessions and ends one of them', async ({ client, assert }) => {
    const user = await createUser()
    const first = await login(client, user)
    const second = await login(client, user)

    const list = await client.get('/api/v1/account/sessions').bearerToken(second)
    const sessions = bodyOf(list).data
    assert.lengthOf(sessions, 2)
    const other = sessions.find((session: { current: boolean }) => !session.current)

    const response = await client.delete(`/api/v1/account/sessions/${other.id}`).bearerToken(second)
    response.assertStatus(204)
    const rejected = await client.get('/api/v1/account/profile').bearerToken(first)
    rejected.assertStatus(401)
    const accepted = await client.get('/api/v1/account/profile').bearerToken(second)
    accepted.assertStatus(200)
  })

  test('cannot end the session of another user', async ({ client }) => {
    const victim = await createUser()
    const victimToken = await login(client, victim)
    const [session] = await User.accessTokens.all(victim)

    const response = await client
      .delete(`/api/v1/account/sessions/${session.identifier}`)
      .loginAs(await createUser())
    response.assertStatus(404)
    const profile = await client.get('/api/v1/account/profile').bearerToken(victimToken)
    profile.assertStatus(200)
  })

  test('ends every session', async ({ client }) => {
    const token = await login(client, await createUser())
    const response = await client.delete('/api/v1/account/sessions').bearerToken(token)
    response.assertStatus(204)
    const profile = await client.get('/api/v1/account/profile').bearerToken(token)
    profile.assertStatus(401)
  })

  test('changing the password ends only the other sessions', async ({ client }) => {
    const user = await createUser()
    const other = await login(client, user)
    const current = await login(client, user)

    const response = await client.put('/api/v1/account/password').bearerToken(current).json({
      currentPassword: PASSWORD,
      password: 'nova-senha-longa',
      passwordConfirmation: 'nova-senha-longa',
    })
    response.assertStatus(200)

    const accepted = await client.get('/api/v1/account/profile').bearerToken(current)
    accepted.assertStatus(200)
    const rejected = await client.get('/api/v1/account/profile').bearerToken(other)
    rejected.assertStatus(401)
    const relogin = await client
      .post('/api/v1/auth/login')
      .json({ email: user.email, password: 'nova-senha-longa' })
    relogin.assertStatus(200)
  })

  test('requires the current password to change it', async ({ client }) => {
    const response = await client
      .put('/api/v1/account/password')
      .loginAs(await createUser())
      .json({
        currentPassword: 'errada',
        password: 'nova-senha-longa',
        passwordConfirmation: 'nova-senha-longa',
      })
    response.assertStatus(422)
    response.assertBodyContains({ error: { code: 'INVALID_CURRENT_PASSWORD' } })
  })
})

test.group('Auth | profile', () => {
  test('updates the name without the password', async ({ client }) => {
    const response = await client
      .patch('/api/v1/account/profile')
      .loginAs(await createUser())
      .json({ fullName: 'Novo Nome' })
    response.assertStatus(200)
    response.assertBodyContains({ data: { fullName: 'Novo Nome', initials: 'NN' } })
  })

  test('requires the password to change the email', async ({ client }) => {
    const user = await createUser()
    const update = (body: object) =>
      client.patch('/api/v1/account/profile').loginAs(user).json(body)

    const missing = await update({ email: 'novo@example.com' })
    missing.assertStatus(422)
    const wrong = await update({ email: 'novo@example.com', currentPassword: 'errada' })
    wrong.assertStatus(422)
    const accepted = await update({ email: 'novo@example.com', currentPassword: PASSWORD })
    accepted.assertStatus(200)
  })

  test('cannot change the own role', async ({ client, assert }) => {
    const user = await createUser()
    await client
      .patch('/api/v1/account/profile')
      .loginAs(user)
      .json({ role: 'ADMIN' } as object)
    await user.refresh()
    assert.equal(user.role, 'OPERATOR')
  })
})

test.group('Auth | users', () => {
  test('an administrator creates and lists users', async ({ client }) => {
    const admin = await createAdmin()
    const created = await client.post('/api/v1/users').loginAs(admin).json({
      email: 'nova@example.com',
      password: 'uma-senha-longa',
      role: 'OPERATOR',
    })
    created.assertStatus(201)

    const list = await client.get('/api/v1/users').loginAs(admin).qs({ search: 'nova@' })
    list.assertStatus(200)
    list.assertBodyContains({ data: [{ email: 'nova@example.com' }], meta: { total: 1 } })
  })

  test('disabling a user ends the sessions', async ({ client, assert }) => {
    const user = await createUser()
    await User.accessTokens.create(user)
    const response = await client
      .patch(`/api/v1/users/${user.id}`)
      .loginAs(await createAdmin())
      .json({ isActive: false })
    response.assertStatus(200)
    assert.lengthOf(await User.accessTokens.all(user), 0)
  })

  test('administrators cannot remove their own access', async ({ client }) => {
    const admin = await createAdmin()
    for (const body of [{ role: 'OPERATOR' as const }, { isActive: false }]) {
      const response = await client.patch(`/api/v1/users/${admin.id}`).loginAs(admin).json(body)
      response.assertStatus(409)
    }
  })
})
