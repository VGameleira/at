import Product from '#models/product'
import { ApiException } from '#exceptions/api_exception'
import { toCents } from '#services/money'
import { likePattern } from '#services/search'
import ProductTransformer from '#transformers/product_transformer'
import {
  createProductValidator,
  listProductsValidator,
  patchProductValidator,
  updateProductStatusValidator,
  updateProductValidator,
} from '#validators/product'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'

type ProductChanges = {
  name?: string
  description?: string | null
  price?: number
  isActive?: boolean
}

/** Replaces the decimal price of the API with the cents that are stored */
function toAttributes({ price, ...attributes }: ProductChanges) {
  return price === undefined ? attributes : { ...attributes, priceCents: toCents(price) }
}

export default class ProductsController {
  async index({ request, serializePage }: HttpContext) {
    const filters = await request.validateUsing(listProductsValidator)
    const query = Product.query()

    if (filters.archived) query.whereNotNull('archived_at')
    else query.whereNull('archived_at')

    if (filters.status) query.where('is_active', filters.status === 'active')
    if (filters.search) {
      query.whereRaw(`name LIKE ? ESCAPE '\\'`, [likePattern(filters.search)])
    }

    const page = await query
      .orderBy(filters.sortBy === 'price' ? 'priceCents' : filters.sortBy, filters.sortOrder)
      .orderBy('id', filters.sortOrder)
      .paginate(filters.page, filters.limit)

    return serializePage(ProductTransformer.paginate(page.all(), page.getMeta()))
  }

  async show({ params, serialize }: HttpContext) {
    return serialize(ProductTransformer.transform(await Product.findOrFail(params.id)))
  }

  async store({ request, response, serialize }: HttpContext) {
    const payload = await request.validateUsing(createProductValidator)
    const product = await Product.create({ isActive: true, ...toAttributes(payload) })

    response.status(201)
    return {
      ...(await serialize(ProductTransformer.transform(product))),
      message: 'Produto cadastrado com sucesso',
    }
  }

  async update({ params, request, serialize }: HttpContext) {
    const payload = await request.validateUsing(updateProductValidator)
    const product = await this.#save(params.id, payload)

    return {
      ...(await serialize(ProductTransformer.transform(product))),
      message: 'Produto atualizado com sucesso',
    }
  }

  async patch({ params, request, serialize }: HttpContext) {
    const payload = await request.validateUsing(patchProductValidator)
    const product = await this.#save(params.id, payload)

    return {
      ...(await serialize(ProductTransformer.transform(product))),
      message: 'Produto atualizado com sucesso',
    }
  }

  async updateStatus({ params, request, serialize }: HttpContext) {
    const payload = await request.validateUsing(updateProductStatusValidator)
    const product = await this.#save(params.id, payload)

    return {
      ...(await serialize(ProductTransformer.transform(product))),
      message: product.isActive ? 'Produto ativado com sucesso' : 'Produto desativado com sucesso',
    }
  }

  /** Archives instead of deleting, which preserves the history of orders */
  async destroy({ params, response }: HttpContext) {
    const product = await Product.findOrFail(params.id)
    if (!product.archivedAt) {
      await product.merge({ archivedAt: DateTime.now(), isActive: false }).save()
    }
    return response.noContent()
  }

  /** The product comes back inactive, to be reviewed before being sold again */
  async restore({ params, serialize }: HttpContext) {
    const product = await Product.findOrFail(params.id)
    await product.merge({ archivedAt: null }).save()

    return {
      ...(await serialize(ProductTransformer.transform(product))),
      message: 'Produto restaurado com sucesso',
    }
  }

  async #save(id: number, changes: ProductChanges) {
    const product = await Product.findOrFail(id)
    if (product.archivedAt) {
      throw new ApiException(409, 'PRODUCT_ARCHIVED', 'O produto está arquivado')
    }
    return product.merge(toAttributes(changes)).save()
  }
}
