import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import Client from '#models/client'
import { bodyOf, createAdmin, createClient, createOrder, createUser } from '#tests/factories'

test.group('Clients', () => {
  test('creates a client', async ({ client, assert }) => {
    const response = await client
      .post('/api/v1/clients')
      .loginAs(await createUser())
      .json({ name: '  Ana  ', phone: '(11) 90000-0001', email: 'ANA@example.com' })

    response.assertStatus(201)
    response.assertBodyContains({ data: { name: 'Ana', email: 'ana@example.com' } })
    assert.match(bodyOf(response).data.createdAt, /^\d{4}-.+Z$/)
  })

  test('accepts the payload of the current frontend, without email', async ({ client }) => {
    const user = await createUser()
    const created = await client
      .post('/api/v1/clients')
      .loginAs(user)
      .json({ name: 'Ana', phone: '11999999999' })
    created.assertStatus(201)
    const { id } = bodyOf(created).data

    const updated = await client
      .put(`/api/v1/clients/${id}`)
      .loginAs(user)
      .json({ id, name: 'Ana Maria', phone: '11999999999' } as any)
    updated.assertStatus(200)
    updated.assertBodyContains({ data: { name: 'Ana Maria', email: null } })
  })

  test('rejects invalid data: {$self}')
    .with([
      { phone: '11999999999' },
      { name: 'A', phone: '11999999999' },
      { name: 'Ana', phone: 'telefone' },
      { name: 'Ana', phone: '123' },
      { name: 'Ana', phone: '1234567890123456' },
      { name: 'Ana', phone: '11999999999', email: 'invalid' },
    ])
    .run(async ({ client }, body) => {
      const response = await client
        .post('/api/v1/clients')
        .loginAs(await createUser())
        .json(body as any)
      response.assertStatus(422)
      response.assertBodyContains({ error: { code: 'VALIDATION_ERROR' } })
    })

  test('rejects an email in use', async ({ client }) => {
    await createClient({ email: 'ana@example.com' })
    const response = await client
      .post('/api/v1/clients')
      .loginAs(await createUser())
      .json({ name: 'Outra', phone: '11999999999', email: 'ana@example.com' })
    response.assertStatus(409)
    response.assertBodyContains({ error: { code: 'EMAIL_ALREADY_IN_USE' } })
  })

  test('shows a client', async ({ client }) => {
    const user = await createUser()
    const { id } = await createClient({ name: 'Ana' })
    const found = await client.get(`/api/v1/clients/${id}`).loginAs(user)
    found.assertStatus(200)
    found.assertBodyContains({ data: { id, name: 'Ana' } })
    const missing = await client.get('/api/v1/clients/999999').loginAs(user)
    missing.assertStatus(404)
    missing.assertBodyContains({ error: { code: 'NOT_FOUND' } })
  })

  test('a partial update keeps the other fields', async ({ client }) => {
    const { id, phone } = await createClient({ email: 'ana@example.com' })
    const response = await client
      .patch(`/api/v1/clients/${id}`)
      .loginAs(await createUser())
      .json({ name: 'Novo Nome' })
    response.assertStatus(200)
    response.assertBodyContains({ data: { name: 'Novo Nome', phone, email: 'ana@example.com' } })
  })

  test('searches by {0}')
    .with([
      ['name', 'souz'],
      ['email', 'bruno@'],
      ['phone, ignoring separators', '2198765'],
      ['formatted phone', '(21) 98765'],
    ])
    .run(async ({ client }, [_, search]) => {
      await createClient({ name: 'Bruno Souza', phone: '(21) 98765-4321', email: 'bruno@x.com' })
      await createClient({ name: 'Carla', phone: '(11) 90000-0001' })

      const response = await client
        .get('/api/v1/clients')
        .loginAs(await createUser())
        .qs({ search })
      response.assertBodyContains({ data: [{ name: 'Bruno Souza' }], meta: { total: 1 } })
    })

  test('treats wildcards in the search literally', async ({ client }) => {
    await createClient({ name: 'Ana' })
    const response = await client
      .get('/api/v1/clients')
      .loginAs(await createUser())
      .qs({ search: '%' })
    response.assertBodyContains({ meta: { total: 0 } })
  })

  test('paginates and sorts', async ({ client, assert }) => {
    for (const name of ['Bia', 'Ana', 'Caio']) await createClient({ name })
    const response = await client
      .get('/api/v1/clients')
      .loginAs(await createUser())
      .qs({ page: 2, limit: 2, sortBy: 'name', sortOrder: 'desc' })

    assert.deepEqual(
      bodyOf(response).data.map(({ name }: { name: string }) => name),
      ['Ana']
    )
    assert.deepEqual(bodyOf(response).meta, { total: 3, perPage: 2, currentPage: 2, lastPage: 2 })
  })

  test('rejects invalid listing parameters: {$self}')
    .with([{ limit: 101 }, { page: 0 }, { sortBy: 'password' }, { sortOrder: 'up' }])
    .run(async ({ client }, qs) => {
      const response = await client
        .get('/api/v1/clients')
        .loginAs(await createUser())
        .qs(qs as any)
      response.assertStatus(422)
    })

  test('archives a client with orders, keeping the history', async ({ client, assert }) => {
    const admin = await createAdmin()
    const order = await createOrder(admin)

    const response = await client.delete(`/api/v1/clients/${order.clientId}`).loginAs(admin)
    response.assertStatus(204)

    const customer = await Client.findOrFail(order.clientId)
    assert.isNotNull(customer.archivedAt)
    const list = await client.get('/api/v1/clients').loginAs(admin)
    list.assertBodyContains({ meta: { total: 0 } })
    const archived = await client.get('/api/v1/clients').loginAs(admin).qs({ archived: true })
    archived.assertBodyContains({ meta: { total: 1 } })
    const shown = await client.get(`/api/v1/orders/${order.id}`).loginAs(admin)
    shown.assertBodyContains({ data: { client: { id: order.clientId } } })
  })

  test('an archived client cannot be changed until restored', async ({ client }) => {
    const admin = await createAdmin()
    const { id } = await createClient({ archivedAt: DateTime.now() })
    const update = () =>
      client.patch(`/api/v1/clients/${id}`).loginAs(admin).json({ name: 'Novo Nome' })

    const denied = await update()
    denied.assertStatus(409)
    const restored = await client.post(`/api/v1/clients/${id}/restore`).loginAs(admin)
    restored.assertStatus(200)
    const accepted = await update()
    accepted.assertStatus(200)
  })

  test('the email of an archived client can be reused, but not restored', async ({ client }) => {
    const admin = await createAdmin()
    const old = await createClient({ email: 'ana@example.com', archivedAt: DateTime.now() })
    const created = await client
      .post('/api/v1/clients')
      .loginAs(admin)
      .json({ name: 'Ana', phone: '11999999999', email: 'ana@example.com' })
    created.assertStatus(201)
    const restored = await client.post(`/api/v1/clients/${old.id}/restore`).loginAs(admin)
    restored.assertStatus(409)
  })
})
