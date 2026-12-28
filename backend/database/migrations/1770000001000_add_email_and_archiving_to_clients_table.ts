import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.raw('ALTER TABLE clients ADD COLUMN email VARCHAR(254) NULL')
    this.schema.raw('ALTER TABLE clients ADD COLUMN archived_at TIMESTAMP NULL')

    /**
     * An email must be unique among active clients only, so that archiving a
     * client releases the address.
     */
    this.schema.raw(
      'CREATE UNIQUE INDEX clients_email_unique ON clients (email) WHERE archived_at IS NULL'
    )
    this.schema.raw('CREATE INDEX clients_name_index ON clients (name)')
  }

  async down() {
    this.schema.raw('DROP INDEX clients_name_index')
    this.schema.raw('DROP INDEX clients_email_unique')
    this.schema.raw('ALTER TABLE clients DROP COLUMN archived_at')
    this.schema.raw('ALTER TABLE clients DROP COLUMN email')
  }
}
