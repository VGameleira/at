/*
|--------------------------------------------------------------------------
| Event listeners
|--------------------------------------------------------------------------
*/

import emitter from '@adonisjs/core/services/emitter'
import logger from '@adonisjs/core/services/logger'

/**
 * Queued emails are sent after the response. Without this listener a delivery
 * failure would go unnoticed.
 */
emitter.on('queued:mail:error', ({ error }) => {
  logger.error({ err: error }, 'Failed to deliver queued email')
})
