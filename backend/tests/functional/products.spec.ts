import { test } from '@japa/runner'
import Product from '#models/product'
import { bodyOf, createAdmin, createOrder, createProduct, createUser } from '#tests/factories'

test.group('Products', () => {
  test('creates an active product and stores cents', async ({ client, assert }) => {
    const response = await client
      .post('/api/v1/products')
      .loginAs(await createAdmin())
      .json({ name: 'Teclado', price: 19.99 })

    response.assertStatus(201)
    response.assertBodyContains({
      data: { name: 'Teclado', price: 19.99, priceCents: 1999, isActive: true, description: null },
    })
    const product = await Product.firstOrFail()
    assert.equal(product.priceCents, 1999)
  })

  test('rejects invalid data: {$self}')
    .with([
      { price: 10 },
      { name: 'Teclado' },
      { name: 'Teclado', price: 0 },
      { name: 'Teclado', price: -1 },
      { name: 'Teclado', price: 1.999 },
      { name: 'Teclado', price: 1_000_000.01 },
      { name: 'Teclado', price: 'caro' },
      { name: 'Teclado', price: 10, description: 'a'.repeat(1001) },
      { name: 'Teclado', price: 10, isActive: 'talvez' },
    ])
    .run(async ({ client }, body) => {
      const response = await client
        .post('/api/v1/products')
        .loginAs(await createAdmin())
        .json(body as any)
      response.assertStatus(422)
    })

  test('shows a product with a real boolean', async ({ client, assert }) => {
    const { id } = await createProduct({ isActive: false })
    const response = await client.get(`/api/v1/products/${id}`).loginAs(await createUser())
    response.assertStatus(200)
    assert.isFalse(bodyOf(response).data.isActive)
  })

  test('updates a product', async ({ client }) => {
    const admin = await createAdmin()
    const { id } = await createProduct({ description: 'Original' })
    const put = await client
      .put(`/api/v1/products/${id}`)
      .loginAs(admin)
      .json({ name: 'Mouse', price: 50, isActive: true })
    put.assertBodyContains({ data: { name: 'Mouse', price: 50, description: 'Original' } })
    const patch = await client.patch(`/api/v1/products/${id}`).loginAs(admin).json({ price: 0.1 })
    patch.assertBodyContains({ data: { name: 'Mouse', price: 0.1, priceCents: 10 } })
  })

  test('deactivates and activates', async ({ client }) => {
    const admin = await createAdmin()
    const { id } = await createProduct()
    for (const isActive of [false, true]) {
      const response = await client
        .patch(`/api/v1/products/${id}/status`)
        .loginAs(admin)
        .json({ isActive })
      response.assertStatus(200)
      response.assertBodyContains({ data: { isActive } })
    }
  })

  test('filters by status, searches and sorts by price', async ({ client, assert }) => {
    const user = await createUser()
    await createProduct({ name: 'Mouse sem fio', priceCents: 9000 })
    await createProduct({ name: 'Mouse', priceCents: 1000 })
    await createProduct({ name: 'Mouse antigo', priceCents: 500, isActive: false })
    await createProduct({ name: 'Teclado', priceCents: 100 })

    const response = await client
      .get('/api/v1/products')
      .loginAs(user)
      .qs({ status: 'active', search: 'mouse', sortBy: 'price', sortOrder: 'asc' })
    assert.deepEqual(
      bodyOf(response).data.map(({ name }: { name: string }) => name),
      ['Mouse', 'Mouse sem fio']
    )
    const inactive = await client.get('/api/v1/products').loginAs(user).qs({ status: 'inactive' })
    inactive.assertBodyContains({ data: [{ name: 'Mouse antigo' }], meta: { total: 1 } })
  })

  test('archiving a sold product preserves past orders', async ({ client }) => {
    const admin = await createAdmin()
    const order = await createOrder(admin)
    await order.load('items')
    const { productId } = order.items[0]

    const response = await client.delete(`/api/v1/products/${productId}`).loginAs(admin)
    response.assertStatus(204)

    const list = await client.get('/api/v1/products').loginAs(admin)
    list.assertBodyContains({ meta: { total: 0 } })
    const shown = await client.get(`/api/v1/orders/${order.id}`).loginAs(admin)
    shown.assertBodyContains({ data: { items: [{ product: { id: productId } }] } })

    const update = await client
      .patch(`/api/v1/products/${productId}/status`)
      .loginAs(admin)
      .json({ isActive: true })
    update.assertStatus(409)
    const restored = await client.post(`/api/v1/products/${productId}/restore`).loginAs(admin)
    restored.assertBodyContains({ data: { isActive: false, archivedAt: null } })
  })
})
