import User from '#models/user'
import { ApiException } from '#exceptions/api_exception'
import { likePattern } from '#services/search'
import UserTransformer from '#transformers/user_transformer'
import { createUserValidator, listUsersValidator, patchUserValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'

export default class UsersController {
  async index({ request, serializePage }: HttpContext) {
    const filters = await request.validateUsing(listUsersValidator)
    const query = User.query()

    if (filters.search) {
      const pattern = likePattern(filters.search)
      query.where((group) => {
        group
          .whereRaw(`full_name LIKE ? ESCAPE '\\'`, [pattern])
          .orWhereRaw(`email LIKE ? ESCAPE '\\'`, [pattern])
      })
    }
    if (filters.role) query.where('role', filters.role)
    if (filters.status) query.where('is_active', filters.status === 'active')

    const page = await query
      .orderBy(filters.sortBy, filters.sortOrder)
      .orderBy('id', filters.sortOrder)
      .paginate(filters.page, filters.limit)

    return serializePage(UserTransformer.paginate(page.all(), page.getMeta()))
  }

  async show({ params, serialize }: HttpContext) {
    return serialize(UserTransformer.transform(await User.findOrFail(params.id)))
  }

  async store({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createUserValidator)
    const user = await User.create({ fullName: null, ...payload, isActive: true })

    response.status(201)
    return {
      ...(await serialize(UserTransformer.transform(user))),
      message: 'Usuário criado com sucesso',
    }
  }

  async patch({ auth, params, request, serialize }: HttpContext) {
    const changes = await request.validateUsing(patchUserValidator)
    const user = await User.findOrFail(params.id)

    /**
     * Administrators cannot demote or disable themselves, so the system never
     * loses its last administrator by accident.
     */
    const losesAccess = changes.isActive === false || (changes.role && changes.role !== 'ADMIN')
    if (user.id === auth.getUserOrFail().id && losesAccess) {
      throw new ApiException(
        409,
        'CANNOT_CHANGE_OWN_ACCESS',
        'Você não pode desativar a própria conta nem alterar o próprio papel'
      )
    }

    await user.merge(changes).save()
    if (changes.password || changes.isActive === false) {
      await user.revokeAccessTokens()
    }

    return {
      ...(await serialize(UserTransformer.transform(user))),
      message: 'Usuário atualizado com sucesso',
    }
  }
}
