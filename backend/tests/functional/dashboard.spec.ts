import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { createAdmin, createClient, createOrder, createProduct } from '#tests/factories'

test.group('Dashboard', () => {
  test('returns zeros for an empty database', async ({ client }) => {
    const response = await client.get('/api/v1/dashboard/summary').loginAs(await createAdmin())
    response.assertStatus(200)
    response.assertBody({
      data: {
        clients: { total: 0 },
        products: { active: 0 },
        orders: { total: 0, pending: 0, preparing: 0, ready: 0, finished: 0, cancelled: 0 },
        sales: { total: 0, totalCents: 0 },
        period: null,
      },
    } as any)
  })

  test('counts by status and sums only finished orders', async ({ client }) => {
    const admin = await createAdmin()
    /** Each order brings its own client and product */
    await createOrder(admin, 'pending', 100)
    await createOrder(admin, 'preparing', 200)
    await createOrder(admin, 'ready', 400)
    await createOrder(admin, 'finished', 1010)
    await createOrder(admin, 'finished', 2020)
    await createOrder(admin, 'cancelled', 5000)
    await createClient({ archivedAt: DateTime.now() })
    await createProduct({ isActive: false })

    const response = await client.get('/api/v1/dashboard/summary').loginAs(admin)
    response.assertBodyContains({
      data: {
        clients: { total: 6 },
        products: { active: 6 },
        orders: { total: 6, pending: 1, preparing: 1, ready: 1, finished: 2, cancelled: 1 },
        sales: { total: 30.3, totalCents: 3030 },
      },
    })
  })

  test('applies the period without changing the general indicators', async ({ client }) => {
    const admin = await createAdmin()
    await createOrder(admin, 'finished', 1000)
    const old = await createOrder(admin, 'finished', 500)
    await old.merge({ createdAt: DateTime.fromISO('2020-05-10T12:00:00Z') }).save()

    const response = await client
      .get('/api/v1/dashboard/summary')
      .loginAs(admin)
      .qs({ startDate: '2020-05-01', endDate: '2020-05-31' })
    response.assertBodyContains({
      data: {
        orders: { total: 2 },
        sales: { totalCents: 1500 },
        period: {
          from: '2020-05-01T03:00:00.000Z',
          until: '2020-06-01T03:00:00.000Z',
          orders: { total: 1, finished: 1 },
          sales: { total: 5, totalCents: 500 },
        },
      },
    })
  })
})
