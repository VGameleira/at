import db from '@adonisjs/lucid/services/db'

export default class HealthController {
  /** Fails with a 500 when the database is unreachable */
  async show() {
    await db.rawQuery('SELECT 1')
    return { data: { status: 'ok' } }
  }
}
