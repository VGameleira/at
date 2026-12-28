import { BaseSchema } from '@adonisjs/lucid/schema'

/**
 * Adds the role and the active flag. Every existing account becomes an
 * operator: the first administrator must be created with "node ace create:admin".
 */
export default class extends BaseSchema {
  async up() {
    this.schema.raw(
      `ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'OPERATOR' CHECK (role IN ('ADMIN', 'OPERATOR'))`
    )
    this.schema.raw('ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT 1')

    /**
     * Emails are now compared in lowercase. Rows that would collide with an
     * existing account are left untouched, to be resolved manually.
     */
    this.schema.raw('UPDATE OR IGNORE users SET email = LOWER(email)')

    this.schema.raw(
      'CREATE INDEX auth_access_tokens_tokenable_id_index ON auth_access_tokens (tokenable_id)'
    )
  }

  async down() {
    this.schema.raw('DROP INDEX auth_access_tokens_tokenable_id_index')
    this.schema.raw('ALTER TABLE users DROP COLUMN is_active')
    this.schema.raw('ALTER TABLE users DROP COLUMN role')
  }
}
