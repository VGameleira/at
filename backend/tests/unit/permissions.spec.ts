import { test } from '@japa/runner'
import { hasPermission, PERMISSIONS, type Permission } from '#policies/permissions'

test.group('Permissions', () => {
  const permissions = Object.keys(PERMISSIONS) as Permission[]

  test('administrators have every permission', ({ assert }) => {
    assert.isTrue(permissions.every((permission) => hasPermission('ADMIN', permission)))
  })

  test('operators have only what customer service requires', ({ assert }) => {
    assert.sameMembers(
      permissions.filter((permission) => hasPermission('OPERATOR', permission)),
      ['clients:read', 'clients:write', 'products:read', 'orders:read', 'orders:write']
    )
  })
})
