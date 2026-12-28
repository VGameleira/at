import vine from '@vinejs/vine'
import { USER_ROLES } from '#policies/permissions'
import { email, listFilters } from '#validators/shared'

const fullName = () => vine.string().trim().minLength(2).maxLength(120)

/**
 * The upper limit only prevents hashing arbitrarily large inputs.
 */
const password = () => vine.string().minLength(8).maxLength(128)
const currentPassword = () => vine.string().maxLength(128)

export const signupValidator = vine.create({
  fullName: fullName().nullable(),
  email: email(),
  password: password(),
  passwordConfirmation: vine.string().sameAs('password'),
})

export const loginValidator = vine.create({
  email: email(),
  password: currentPassword(),
})

export const updateProfileValidator = vine.create({
  fullName: fullName().nullable().optional(),
  email: email().optional(),
  currentPassword: currentPassword().optional().requiredIfExists('email'),
})

export const changePasswordValidator = vine.create({
  currentPassword: currentPassword(),
  password: password(),
  passwordConfirmation: vine.string().sameAs('password'),
})

export const forgotPasswordValidator = vine.create({
  email: email(),
})

export const resetPasswordValidator = vine.create({
  token: vine.string().maxLength(128),
  password: password(),
  passwordConfirmation: vine.string().sameAs('password'),
})

/**
 * Validators for the management of users by an administrator
 */
export const createUserValidator = vine.create({
  fullName: fullName().nullable().optional(),
  email: email(),
  password: password(),
  role: vine.enum(USER_ROLES),
})

export const patchUserValidator = vine.create({
  fullName: fullName().nullable().optional(),
  email: email().optional(),
  password: password().optional(),
  role: vine.enum(USER_ROLES).optional(),
  isActive: vine.boolean().optional(),
})

export const listUsersValidator = vine.create({
  ...listFilters(['id', 'fullName', 'email', 'createdAt'], {
    sortBy: 'fullName',
    sortOrder: 'asc',
  }),
  role: vine.enum(USER_ROLES).optional(),
  status: vine.enum(['active', 'inactive']).optional(),
})
