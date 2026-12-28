import { test } from '@japa/runner'
import router from '@adonisjs/core/services/router'
import testUtils from '@adonisjs/core/services/test_utils'
import db from '@adonisjs/lucid/services/db'
import HttpExceptionHandler from '#exceptions/handler'
import { bodyOf, createUser } from '#tests/factories'

test.group('HTTP', () => {
  test('runs against the isolated database', async ({ assert }) => {
    const [{ file }] = await db.rawQuery('PRAGMA database_list')
    assert.match(file, /test\.sqlite3$/)
  })

  test('reports its health', async ({ client }) => {
    const response = await client.get('/health')
    response.assertStatus(200)
    response.assertBody({ data: { status: 'ok' } })
  })

  test('uses the standard error for unknown routes and non-numeric ids', async ({
    client,
    assert,
  }) => {
    const user = await createUser()
    for (const path of ['/api/v1/nada', '/api/v1/products/abc']) {
      const response = await client.get(path).loginAs(user)
      response.assertStatus(404)
      assert.deepEqual(bodyOf(response), {
        error: { code: 'ROUTE_NOT_FOUND', message: 'Rota não encontrada', details: [] },
      })
    }
  })

  test('answers malformed JSON with a 400', async ({ client }) => {
    const response = await client
      .post('/api/v1/auth/login')
      .header('content-type', 'application/json')
      .setup((request) => {
        request.request.send('{"email":')
      })
    response.assertStatus(400)
    response.assertBodyContains({ error: { code: 'BAD_REQUEST' } })
  })

  test('hides the details of unexpected errors in production', async ({ assert }) => {
    class ProductionHandler extends HttpExceptionHandler {
      protected debug = false
    }
    const ctx = await testUtils.createHttpContext()
    await new ProductionHandler().handle(new Error('SQLITE: secret table'), ctx)

    assert.equal(ctx.response.getStatus(), 500)
    assert.deepEqual(ctx.response.getBody(), {
      error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor', details: [] },
    })
  })

  test('allows only the configured origins', async ({ client, assert }) => {
    const allowed = await client.get('/health').header('origin', 'http://localhost:4200')
    assert.equal(allowed.header('access-control-allow-origin'), 'http://localhost:4200')
    const denied = await client.get('/health').header('origin', 'http://evil.example')
    assert.isUndefined(denied.header('access-control-allow-origin'))
  })

  test('route names are unique', ({ assert }) => {
    const names = Object.values(router.toJSON())
      .flat()
      .map((route) => route.name)
      .filter(Boolean)
    assert.lengthOf(new Set(names), names.length)
  })
})
