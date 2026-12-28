import { test } from '@japa/runner'
import { canTransition, ORDER_STATUSES } from '#services/order_status'

const ALLOWED = [
  'pending > preparing',
  'pending > cancelled',
  'preparing > ready',
  'preparing > cancelled',
  'ready > finished',
  'ready > cancelled',
]

test.group('Order status', () => {
  test('allows only the documented transitions', ({ assert }) => {
    const accepted = ORDER_STATUSES.flatMap((from) =>
      ORDER_STATUSES.filter((to) => canTransition(from, to)).map((to) => `${from} > ${to}`)
    )
    assert.sameMembers(accepted, ALLOWED)
  })
})
