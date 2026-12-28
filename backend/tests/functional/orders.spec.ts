import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import Order from '#models/order'
import OrderItem from '#models/order_item'
import OrderStatusHistory from '#models/order_status_history'
import { ORDER_STATUSES } from '#services/order_status'
import { bodyOf, createClient, createOrder, createProduct, createUser } from '#tests/factories'

test.group('Orders | create', () => {
  test('calculates the values from the database, ignoring sent prices', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    const customer = await createClient()
    const cheap = await createProduct({ name: 'Bala', priceCents: 10 })
    const other = await createProduct({ name: 'Café', priceCents: 1999 })

    const response = await client
      .post('/api/v1/orders')
      .loginAs(user)
      .json({
        clientId: customer.id,
        total: 0.01,
        items: [
          { productId: cheap.id, quantity: 3, unitPrice: 0.01, total: 0.01 },
          { productId: other.id, quantity: 2, price: 0 },
        ],
      } as any)

    response.assertStatus(201)
    const { data } = bodyOf(response)
    assert.equal(data.status, 'pending')
    /** With floats, 0.1 * 3 + 19.99 * 2 is 40.279999999999994 */
    assert.strictEqual(data.total, 40.28)
    assert.strictEqual(data.totalCents, 4028)
    assert.deepEqual(
      data.items.map(({ productName, quantity, unitPrice, total }: any) => ({
        productName,
        quantity,
        unitPrice,
        total,
      })),
      [
        { productName: 'Bala', quantity: 3, unitPrice: 0.1, total: 0.3 },
        { productName: 'Café', quantity: 2, unitPrice: 19.99, total: 39.98 },
      ]
    )
    assert.equal(data.client.id, customer.id)
  })

  test('keeps the price and name paid after the product changes', async ({ client }) => {
    const user = await createUser()
    const order = await createOrder(user, 'pending', 1000)
    await order.load('items', (items) => items.preload('product'))
    const { product, productName } = order.items[0]
    await product.merge({ priceCents: 9999, name: 'Outro nome' }).save()

    const response = await client.get(`/api/v1/orders/${order.id}`).loginAs(user)
    response.assertBodyContains({ data: { total: 10, items: [{ unitPrice: 10, productName }] } })
  })

  test('rejects unknown and unavailable clients and products', async ({ client, assert }) => {
    const user = await createUser()
    const customer = await createClient()
    const archived = await createClient({ archivedAt: DateTime.now() })
    const active = await createProduct()
    const inactive = await createProduct({ isActive: false })

    const cases = [
      { clientId: 999999, productId: active.id, status: 404, code: 'CLIENT_NOT_FOUND' },
      { clientId: archived.id, productId: active.id, status: 409, code: 'CLIENT_ARCHIVED' },
      { clientId: customer.id, productId: 999999, status: 404, code: 'PRODUCT_NOT_FOUND' },
      { clientId: customer.id, productId: inactive.id, status: 409, code: 'PRODUCT_INACTIVE' },
    ]
    for (const { clientId, productId, status, code } of cases) {
      const response = await client
        .post('/api/v1/orders')
        .loginAs(user)
        .json({ clientId, items: [{ productId, quantity: 1 }] })
      response.assertStatus(status)
      response.assertBodyContains({ error: { code } })
    }
    assert.lengthOf(await Order.all(), 0)
  })

  test('rejects invalid quantities and items', async ({ client, assert }) => {
    const user = await createUser()
    const { id: clientId } = await createClient()
    const { id: productId } = await createProduct()
    const invalid = [
      [],
      [{ productId, quantity: 0 }],
      [{ productId, quantity: -1 }],
      [{ productId, quantity: 1.5 }],
      [{ productId, quantity: 10_001 }],
      [{ productId }],
      [
        { productId, quantity: 1 },
        { productId, quantity: 2 },
      ],
    ]
    for (const items of invalid) {
      const response = await client
        .post('/api/v1/orders')
        .loginAs(user)
        .json({ clientId, items } as any)
      assert.equal(response.status(), 422, JSON.stringify(items))
    }
  })

  test('rolls everything back when an item fails', async ({ client, assert }) => {
    const { id: clientId } = await createClient()
    const first = await createProduct()
    const second = await createProduct()
    /** Fails after the order and the first item were inserted */
    await db.rawQuery(
      `CREATE TRIGGER fail_item BEFORE INSERT ON order_items WHEN NEW.product_id = ${second.id}
       BEGIN SELECT RAISE(ABORT, 'forced failure'); END`
    )

    const response = await client
      .post('/api/v1/orders')
      .loginAs(await createUser())
      .json({
        clientId,
        items: [
          { productId: first.id, quantity: 1 },
          { productId: second.id, quantity: 1 },
        ],
      })

    response.assertStatus(500)
    assert.lengthOf(await Order.all(), 0)
    assert.lengthOf(await OrderItem.all(), 0)
    assert.lengthOf(await OrderStatusHistory.all(), 0)
  })
})

test.group('Orders | status', () => {
  test('goes through the whole flow, recording the history', async ({ client, assert }) => {
    const user = await createUser()
    const order = await createOrder(user)

    for (const status of ['preparing', 'ready', 'finished'] as const) {
      const response = await client
        .patch(`/api/v1/orders/${order.id}/status`)
        .loginAs(user)
        .json({ status, note: `para ${status}` })
      response.assertStatus(200)
      response.assertBodyContains({ data: { status, client: { id: order.clientId } } })
      assert.lengthOf(bodyOf(response).data.items, 1)
    }

    const history = await client.get(`/api/v1/orders/${order.id}/history`).loginAs(user)
    history.assertStatus(200)
    assert.deepEqual(
      bodyOf(history).data.map((entry: any) => [entry.fromStatus, entry.toStatus, entry.note]),
      [
        [null, 'pending', null],
        ['pending', 'preparing', 'para preparing'],
        ['preparing', 'ready', 'para ready'],
        ['ready', 'finished', 'para finished'],
      ]
    )
    assert.isTrue(bodyOf(history).data.every((entry: any) => entry.user.id === user.id))
  })

  test('cancels a {$self} order')
    .with(['pending', 'preparing', 'ready'] as const)
    .run(async ({ client }, status) => {
      const user = await createUser()
      const order = await createOrder(user, status)
      const response = await client
        .patch(`/api/v1/orders/${order.id}/status`)
        .loginAs(user)
        .json({ status: 'cancelled' })
      response.assertStatus(200)
      response.assertBodyContains({ data: { status: 'cancelled' } })
    })

  test('a {$self} order cannot change')
    .with(['finished', 'cancelled'] as const)
    .run(async ({ client, assert }, status) => {
      const user = await createUser()
      const order = await createOrder(user, status)
      const entries = await OrderStatusHistory.query().where('order_id', order.id)

      for (const next of ORDER_STATUSES) {
        const response = await client
          .patch(`/api/v1/orders/${order.id}/status`)
          .loginAs(user)
          .json({ status: next })
        response.assertStatus(409)
        response.assertBodyContains({ error: { code: 'INVALID_STATUS_TRANSITION' } })
      }
      await order.refresh()
      assert.equal(order.status, status)
      assert.lengthOf(await OrderStatusHistory.query().where('order_id', order.id), entries.length)
    })

  test('rejects skipped steps and unknown statuses', async ({ client }) => {
    const user = await createUser()
    const order = await createOrder(user)
    const change = (status: any) =>
      client.patch(`/api/v1/orders/${order.id}/status`).loginAs(user).json({ status })

    const skipped = await change('finished')
    skipped.assertStatus(409)
    const unknown = await change('lost')
    unknown.assertStatus(422)
  })

  test('concurrent changes are applied only once', async ({ client, assert }) => {
    const user = await createUser()
    const order = await createOrder(user)
    const responses = await Promise.all(
      [1, 2, 3].map(() =>
        client
          .patch(`/api/v1/orders/${order.id}/status`)
          .loginAs(user)
          .json({ status: 'preparing' })
      )
    )
    assert.sameMembers(
      responses.map((response) => response.status()),
      [200, 409, 409]
    )
  })
})

test.group('Orders | list', () => {
  test('filters by status, client, search and period', async ({ client, assert }) => {
    const user = await createUser()
    const recent = await createOrder(user, 'pending')
    const old = await createOrder(user, 'finished')
    /** 23:30 of January 31st in São Paulo */
    await old.merge({ createdAt: DateTime.fromISO('2026-02-01T02:30:00Z') }).save()
    await recent.load('client')
    await recent.client.merge({ name: 'Zuleica' }).save()

    const list = async (qs: any) => {
      const response = await client.get('/api/v1/orders').loginAs(user).qs(qs)
      response.assertStatus(200)
      return bodyOf(response).data.map(({ id }: { id: number }) => id)
    }

    assert.deepEqual(await list({}), [recent.id, old.id])
    assert.deepEqual(await list({ status: 'finished' }), [old.id])
    assert.deepEqual(await list({ clientId: recent.clientId }), [recent.id])
    assert.deepEqual(await list({ search: 'zulei' }), [recent.id])
    assert.deepEqual(await list({ search: String(old.id) }), [old.id])
    assert.deepEqual(await list({ startDate: '2026-01-01', endDate: '2026-01-31' }), [old.id])
    assert.deepEqual(await list({ startDate: '2026-02-01', endDate: '2026-02-28' }), [])
  })

  test('rejects invalid dates', async ({ client }) => {
    const user = await createUser()
    for (const qs of [
      { startDate: '31/01/2026' },
      { startDate: '2026-02-30' },
      { startDate: '2026-02-01', endDate: '2026-01-01' },
    ]) {
      const response = await client.get('/api/v1/orders').loginAs(user).qs(qs)
      response.assertStatus(422)
    }
  })
})
