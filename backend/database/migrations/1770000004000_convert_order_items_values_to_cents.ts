import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw(
      'ALTER TABLE order_items ADD COLUMN unit_price_cents INTEGER NOT NULL DEFAULT 0 CHECK (unit_price_cents >= 0)'
    )
    this.schema.raw(
      'ALTER TABLE order_items ADD COLUMN total_cents INTEGER NOT NULL DEFAULT 0 CHECK (total_cents >= 0)'
    )
    this.schema.raw(
      'UPDATE order_items SET unit_price_cents = CAST(ROUND(unit_price * 100) AS INTEGER), total_cents = CAST(ROUND(total * 100) AS INTEGER)'
    )
    this.schema.raw('ALTER TABLE order_items DROP COLUMN unit_price')
    this.schema.raw('ALTER TABLE order_items DROP COLUMN total')

    /**
     * Snapshot of the product name, so that renaming a product does not
     * rewrite the history of past orders.
     */
    this.schema.raw(
      `ALTER TABLE order_items ADD COLUMN product_name VARCHAR(255) NOT NULL DEFAULT ''`
    )
    this.schema.raw(
      'UPDATE order_items SET product_name = (SELECT name FROM products WHERE products.id = order_items.product_id)'
    )

    /**
     * The check only requires a positive value because the previous validator
     * accepted fractional quantities, which may exist in current databases.
     */
    this.schema.raw(
      'ALTER TABLE order_items ADD COLUMN checked_quantity INTEGER NOT NULL DEFAULT 1 CHECK (checked_quantity > 0)'
    )
    this.schema.raw('UPDATE order_items SET checked_quantity = quantity')
    this.schema.raw('ALTER TABLE order_items DROP COLUMN quantity')
    this.schema.raw('ALTER TABLE order_items RENAME COLUMN checked_quantity TO quantity')

    this.schema.raw('CREATE INDEX order_items_order_id_index ON order_items (order_id)')
    this.schema.raw('CREATE INDEX order_items_product_id_index ON order_items (product_id)')
  }

  async down() {
    this.schema.raw('DROP INDEX order_items_product_id_index')
    this.schema.raw('DROP INDEX order_items_order_id_index')

    this.schema.raw('ALTER TABLE order_items ADD COLUMN plain_quantity INTEGER NOT NULL DEFAULT 1')
    this.schema.raw('UPDATE order_items SET plain_quantity = quantity')
    this.schema.raw('ALTER TABLE order_items DROP COLUMN quantity')
    this.schema.raw('ALTER TABLE order_items RENAME COLUMN plain_quantity TO quantity')
    this.schema.raw('ALTER TABLE order_items DROP COLUMN product_name')

    this.schema.raw(
      'ALTER TABLE order_items ADD COLUMN unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0'
    )
    this.schema.raw('ALTER TABLE order_items ADD COLUMN total DECIMAL(10, 2) NOT NULL DEFAULT 0')
    this.schema.raw(
      'UPDATE order_items SET unit_price = unit_price_cents / 100.0, total = total_cents / 100.0'
    )
    this.schema.raw('ALTER TABLE order_items DROP COLUMN total_cents')
    this.schema.raw('ALTER TABLE order_items DROP COLUMN unit_price_cents')
  }
}
