import Client from '#models/client'
import { ApiException } from '#exceptions/api_exception'
import { likePattern } from '#services/search'
import ClientTransformer from '#transformers/client_transformer'
import {
  createClientValidator,
  listClientsValidator,
  patchClientValidator,
  updateClientValidator,
} from '#validators/client'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

/** The phone as stored, without the separators accepted by the validator */
const PHONE_DIGITS = ['+', '-', '.', '(', ')', ' '].reduce(
  (sql, separator) => `REPLACE(${sql}, '${separator}', '')`,
  'phone'
)

export default class ClientsController {
  async index({ request, serializePage }: HttpContext) {
    const filters = await request.validateUsing(listClientsValidator)
    const query = Client.query()

    if (filters.archived) query.whereNotNull('archived_at')
    else query.whereNull('archived_at')

    if (filters.search) {
      const pattern = likePattern(filters.search)
      const digits = filters.search.replace(/[\s().+-]/g, '')

      query.where((group) => {
        group
          .whereRaw(`name LIKE ? ESCAPE '\\'`, [pattern])
          .orWhereRaw(`email LIKE ? ESCAPE '\\'`, [pattern])
        if (/^\d+$/.test(digits)) {
          group.orWhereRaw(`${PHONE_DIGITS} LIKE ?`, [`%${digits}%`])
        }
      })
    }

    const page = await query
      .orderBy(filters.sortBy, filters.sortOrder)
      .orderBy('id', filters.sortOrder)
      .paginate(filters.page, filters.limit)

    return serializePage(ClientTransformer.paginate(page.all(), page.getMeta()))
  }

  async show({ params, serialize }: HttpContext) {
    return serialize(ClientTransformer.transform(await Client.findOrFail(params.id)))
  }

  async store({ request, response, serialize }: HttpContext) {
    const client = await Client.create(await request.validateUsing(createClientValidator))

    response.status(201)
    return {
      ...(await serialize(ClientTransformer.transform(client))),
      message: 'Cliente cadastrado com sucesso',
    }
  }

  async update({ params, request, serialize }: HttpContext) {
    const payload = await request.validateUsing(updateClientValidator)
    const client = await this.#save(params.id, payload)

    return {
      ...(await serialize(ClientTransformer.transform(client))),
      message: 'Cliente atualizado com sucesso',
    }
  }

  async patch({ params, request, serialize }: HttpContext) {
    const payload = await request.validateUsing(patchClientValidator)
    const client = await this.#save(params.id, payload)

    return {
      ...(await serialize(ClientTransformer.transform(client))),
      message: 'Cliente atualizado com sucesso',
    }
  }

  /** Archives instead of deleting, which preserves the history of orders */
  async destroy({ params, response }: HttpContext) {
    const client = await Client.findOrFail(params.id)
    if (!client.archivedAt) {
      await client.merge({ archivedAt: DateTime.now() }).save()
    }
    return response.noContent()
  }

  async restore({ params, serialize }: HttpContext) {
    const client = await Client.findOrFail(params.id)
    await client.merge({ archivedAt: null }).save()

    return {
      ...(await serialize(ClientTransformer.transform(client))),
      message: 'Cliente restaurado com sucesso',
    }
  }

  async #save(id: number, changes: Partial<Pick<Client, 'name' | 'phone' | 'email'>>) {
    const client = await Client.findOrFail(id)
    if (client.archivedAt) {
      throw new ApiException(409, 'CLIENT_ARCHIVED', 'O cliente está arquivado')
    }
    return client.merge(changes).save()
  }
}
