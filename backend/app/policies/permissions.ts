export const USER_ROLES = ['ADMIN', 'OPERATOR'] as const
export type UserRole = (typeof USER_ROLES)[number]

/**
 * Single source of truth for authorization: every private route declares the
 * permission it needs and this table says which roles have it.
 */
export const PERMISSIONS = {
  'clients:read': ['ADMIN', 'OPERATOR'],
  'clients:write': ['ADMIN', 'OPERATOR'],
  'clients:archive': ['ADMIN'],
  'products:read': ['ADMIN', 'OPERATOR'],
  'products:write': ['ADMIN'],
  'orders:read': ['ADMIN', 'OPERATOR'],
  'orders:write': ['ADMIN', 'OPERATOR'],
  'dashboard:read': ['ADMIN'],
  'users:manage': ['ADMIN'],
} as const satisfies Record<string, readonly UserRole[]>

export type Permission = keyof typeof PERMISSIONS

export function hasPermission(role: UserRole, permission: Permission): boolean {
  const allowedRoles: readonly UserRole[] = PERMISSIONS[permission]
  return allowedRoles.includes(role)
}
