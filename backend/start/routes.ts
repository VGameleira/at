/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes. Every private route
| declares the permission it requires (see app/policies/permissions.ts).
|
*/

import env from '#start/env'
import { middleware } from '#start/kernel'
import { authThrottle, passwordThrottle } from '#start/limiter'
import app from '@adonisjs/core/services/app'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

router.get('/', () => {
  return { hello: 'world' }
})
router.get('health', [controllers.Health, 'show']).as('health')

if (env.get('API_DOCS_ENABLED', !app.inProduction)) {
  router
    .group(() => {
      router.get('/', [controllers.Docs, 'show'])
      router.get('openapi.json', [controllers.Docs, 'document'])
      router
        .get('assets/:file', [controllers.Docs, 'asset'])
        .where('file', /^swagger-ui(-bundle\.js|\.css)$/)
    })
    .prefix('docs')
    .as('docs')
}

router
  .group(() => {
    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessTokens, 'store'])
        router.post('forgot-password', [controllers.PasswordResets, 'store'])
        router.post('reset-password', [controllers.PasswordResets, 'update'])
      })
      .prefix('auth')
      .as('auth')
      .use(authThrottle)

    router
      .group(() => {
        router
          .group(() => {
            router.get('profile', [controllers.Profile, 'show'])
            router.patch('profile', [controllers.Profile, 'update']).use(passwordThrottle)
            router.put('password', [controllers.Profile, 'updatePassword']).use(passwordThrottle)
            router.post('logout', [controllers.AccessTokens, 'destroy'])
            router.get('sessions', [controllers.Sessions, 'index'])
            router.delete('sessions', [controllers.Sessions, 'destroyAll'])
            router.delete('sessions/:id', [controllers.Sessions, 'destroy'])
          })
          .prefix('account')
          .as('profile')

        router
          .group(() => {
            router.get('/', [controllers.Users, 'index'])
            router.get('/:id', [controllers.Users, 'show'])
            router.post('/', [controllers.Users, 'store'])
            router.patch('/:id', [controllers.Users, 'patch'])
          })
          .prefix('users')
          .as('users')
          .use(middleware.can('users:manage'))

        router
          .group(() => {
            router.get('/', [controllers.Clients, 'index']).use(middleware.can('clients:read'))
            router.get('/:id', [controllers.Clients, 'show']).use(middleware.can('clients:read'))
            router.post('/', [controllers.Clients, 'store']).use(middleware.can('clients:write'))
            router.put('/:id', [controllers.Clients, 'update']).use(middleware.can('clients:write'))
            router
              .patch('/:id', [controllers.Clients, 'patch'])
              .use(middleware.can('clients:write'))
            router
              .delete('/:id', [controllers.Clients, 'destroy'])
              .use(middleware.can('clients:archive'))
            router
              .post('/:id/restore', [controllers.Clients, 'restore'])
              .use(middleware.can('clients:archive'))
          })
          .prefix('clients')
          .as('clients')

        router
          .group(() => {
            router.get('/', [controllers.Products, 'index']).use(middleware.can('products:read'))
            router.get('/:id', [controllers.Products, 'show']).use(middleware.can('products:read'))
            router
              .group(() => {
                router.post('/', [controllers.Products, 'store'])
                router.put('/:id', [controllers.Products, 'update'])
                router.patch('/:id', [controllers.Products, 'patch'])
                router.patch('/:id/status', [controllers.Products, 'updateStatus'])
                router.delete('/:id', [controllers.Products, 'destroy'])
                router.post('/:id/restore', [controllers.Products, 'restore'])
              })
              .use(middleware.can('products:write'))
          })
          .prefix('products')
          .as('products')

        router
          .group(() => {
            router.get('/', [controllers.Orders, 'index']).use(middleware.can('orders:read'))
            router.get('/:id', [controllers.Orders, 'show']).use(middleware.can('orders:read'))
            router
              .get('/:id/history', [controllers.Orders, 'history'])
              .use(middleware.can('orders:read'))
            router.post('/', [controllers.Orders, 'store']).use(middleware.can('orders:write'))
            router
              .patch('/:id/status', [controllers.Orders, 'updateStatus'])
              .use(middleware.can('orders:write'))
          })
          .prefix('orders')
          .as('orders')

        router
          .get('dashboard/summary', [controllers.Dashboard, 'summary'])
          .use(middleware.can('dashboard:read'))
      })
      .use(middleware.auth())
  })
  .prefix('/api/v1')
  .where('id', router.matchers.number())
