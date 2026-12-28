import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(
      'ALTER TABLE orders ADD COLUMN total_cents INTEGER NOT NULL DEFAULT 0 CHECK (total_cents >= 0)'
    )
    this.schema.raw('UPDATE orders SET total_cents = CAST(ROUND(total * 100) AS INTEGER)')
    this.schema.raw('ALTER TABLE orders DROP COLUMN total')

    /**
     * SQLite cannot add a CHECK to an existing column, hence the column is
     * replaced by a constrained copy.
     */
    this.schema.raw(
      `ALTER TABLE orders ADD COLUMN checked_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (checked_status IN ('pending', 'preparing', 'ready', 'finished', 'cancelled'))`
    )
    this.schema.raw('UPDATE orders SET checked_status = status')
    this.schema.raw('ALTER TABLE orders DROP COLUMN status')
    this.schema.raw('ALTER TABLE orders RENAME COLUMN checked_status TO status')

    this.schema.raw('CREATE INDEX orders_client_id_index ON orders (client_id)')
    this.schema.raw('CREATE INDEX orders_created_at_index ON orders (created_at)')
    this.schema.raw('CREATE INDEX orders_status_created_at_index ON orders (status, created_at)')
  }

  async down() {
    this.schema.raw('DROP INDEX orders_status_created_at_index')
    this.schema.raw('DROP INDEX orders_created_at_index')
    this.schema.raw('DROP INDEX orders_client_id_index')

    this.schema.raw(
      `ALTER TABLE orders ADD COLUMN plain_status VARCHAR(255) NOT NULL DEFAULT 'pending'`
    )
    this.schema.raw('UPDATE orders SET plain_status = status')
    this.schema.raw('ALTER TABLE orders DROP COLUMN status')
    this.schema.raw('ALTER TABLE orders RENAME COLUMN plain_status TO status')

    this.schema.raw('ALTER TABLE orders ADD COLUMN total DECIMAL(10, 2) NOT NULL DEFAULT 0')
    this.schema.raw('UPDATE orders SET total = total_cents / 100.0')
    this.schema.raw('ALTER TABLE orders DROP COLUMN total_cents')
  }
}
