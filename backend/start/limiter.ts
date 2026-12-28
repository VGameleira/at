/*
|--------------------------------------------------------------------------
| HTTP limiters
|--------------------------------------------------------------------------
*/

import limiter from '@adonisjs/limiter/services/main'

/**
 * Public authentication endpoints, limited by IP address. Repeated failures for
 * the same account are handled by the login action itself.
 */
export const authThrottle = limiter.define('auth', () => {
  return limiter.allowRequests(20).every('1 minute')
})

/**
 * Actions that confirm the current password of a logged-in user.
 */
export const passwordThrottle = limiter.define('password', (ctx) => {
  return limiter
    .allowRequests(10)
    .every('15 minutes')
    .usingKey(`user_${ctx.auth.getUserOrFail().id}`)
})
