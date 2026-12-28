import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Columns are added and dropped with native ALTER TABLE statements on purpose.
 * The query builder recreates the whole table to drop a column on SQLite, which
 * would trigger the RESTRICT and CASCADE rules of the tables referencing it.
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw('ALTER TABLE products ADD COLUMN description TEXT NULL')
    this.schema.raw('ALTER TABLE products ADD COLUMN archived_at TIMESTAMP NULL')
    this.schema.raw(
      'ALTER TABLE products ADD COLUMN price_cents INTEGER NOT NULL DEFAULT 0 CHECK (price_cents >= 0)'
    )
    this.schema.raw('UPDATE products SET price_cents = CAST(ROUND(price * 100) AS INTEGER)')
    this.schema.raw('ALTER TABLE products DROP COLUMN price')
    this.schema.raw('CREATE INDEX products_name_index ON products (name)')
  }

  async down() {
    this.schema.raw('DROP INDEX products_name_index')
    this.schema.raw('ALTER TABLE products ADD COLUMN price DECIMAL(10, 2) NOT NULL DEFAULT 0')
    this.schema.raw('UPDATE products SET price = price_cents / 100.0')
    this.schema.raw('ALTER TABLE products DROP COLUMN price_cents')
    this.schema.raw('ALTER TABLE products DROP COLUMN archived_at')
    this.schema.raw('ALTER TABLE products DROP COLUMN description')
  }
}
