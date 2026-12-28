import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import Order from '#models/order'
import User from '#models/user'
import { ORDER_STATUSES } from '#services/order_status'

test.group('Demo seeder', () => {
  test('creates orders in every status and can run twice', async ({ assert }) => {
    await testUtils.db().seed()
    await testUtils.db().seed()

    assert.lengthOf(await User.query().where('role', 'ADMIN'), 1)
    const orders = await Order.all()
    assert.lengthOf(orders, 8)
    assert.sameMembers([...new Set(orders.map(({ status }) => status))], [...ORDER_STATUSES])
  })
})
