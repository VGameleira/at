import { test } from '@japa/runner'
import router from '@adonisjs/core/services/router'
import { openApiDocument } from '#openapi/document'
import { createAdmin, createUser } from '#tests/factories'

const PUBLIC_ROUTES = [
  'GET /',
  'GET /health',
  'GET /docs',
  'GET /docs/openapi.json',
  'GET /docs/assets/:file',
  'POST /api/v1/auth/signup',
  'POST /api/v1/auth/login',
  'POST /api/v1/auth/forgot-password',
  'POST /api/v1/auth/reset-password',
]

/** What an operator must not reach. The rest of the private routes is allowed */
const ADMIN_ROUTES = [
  'GET /api/v1/users',
  'GET /api/v1/users/:id',
  'POST /api/v1/users',
  'PATCH /api/v1/users/:id',
  'DELETE /api/v1/clients/:id',
  'POST /api/v1/clients/:id/restore',
  'POST /api/v1/products',
  'PUT /api/v1/products/:id',
  'PATCH /api/v1/products/:id',
  'PATCH /api/v1/products/:id/status',
  'DELETE /api/v1/products/:id',
  'POST /api/v1/products/:id/restore',
  'GET /api/v1/dashboard/summary',
]

function registeredRoutes() {
  return Object.values(router.toJSON())
    .flat()
    .flatMap(({ methods, pattern }) =>
      methods.filter((method) => method !== 'HEAD').map((method) => `${method} ${pattern}`)
    )
}

const privateRoutes = () => registeredRoutes().filter((route) => !PUBLIC_ROUTES.includes(route))

function parse(route: string) {
  const [method, pattern] = route.split(' ')
  return { method, url: pattern.replace(':id', '999999') }
}

test.group('Access control', () => {
  test('every private route requires authentication', async ({ client, assert }) => {
    assert.isAbove(privateRoutes().length, 25)
    for (const route of privateRoutes()) {
      const { method, url } = parse(route)
      const response = await client.request(url, method)
      assert.equal(response.status(), 401, route)
    }
  })

  test('operators are kept out of the administrative routes only', async ({ client, assert }) => {
    for (const route of privateRoutes()) {
      const { method, url } = parse(route)
      const response = await client.request(url, method).loginAs(await createUser())
      assert.equal(response.status() === 403, ADMIN_ROUTES.includes(route), route)
    }
  }).timeout(60_000)

  test('administrators are never forbidden', async ({ client, assert }) => {
    for (const route of ADMIN_ROUTES) {
      const { method, url } = parse(route)
      const response = await client.request(url, method).loginAs(await createAdmin())
      assert.notInclude([401, 403], response.status(), route)
    }
  })
})

test.group('OpenAPI', () => {
  test('documents exactly the registered routes', ({ assert }) => {
    const undocumented = ['GET /', 'GET /docs', 'GET /docs/openapi.json', 'GET /docs/assets/:file']
    const documented = Object.entries(openApiDocument.paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => `${method.toUpperCase()} ${path.replace('{id}', ':id')}`)
    )
    assert.sameMembers(
      documented,
      registeredRoutes().filter((route) => !undocumented.includes(route))
    )
  })

  test('only references existing schemas', ({ assert }) => {
    const references = JSON.stringify(openApiDocument).matchAll(/#\/components\/schemas\/(\w+)/g)
    for (const [, name] of references) {
      assert.property(openApiDocument.components.schemas, name)
    }
  })

  test('serves the documentation page and its assets', async ({ client }) => {
    for (const path of ['/docs', '/docs/openapi.json', '/docs/assets/swagger-ui.css']) {
      const response = await client.get(path)
      response.assertStatus(200)
    }
    const other = await client.get('/docs/assets/package.json')
    other.assertStatus(404)
  })
})
