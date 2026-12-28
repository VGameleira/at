/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  // Database
  DB_DATABASE: Env.schema.string.optional(),

  // HTTP
  CORS_ORIGIN: Env.schema.string.optional(),
  TRUST_PROXY: Env.schema.string.optional(),

  // Features
  ACCESS_TOKEN_TTL: Env.schema.string.optional(),
  SIGNUP_ENABLED: Env.schema.boolean.optional(),
  API_DOCS_ENABLED: Env.schema.boolean.optional(),
  REPORT_TIMEZONE: Env.schema.string.optional(),

  // Demo data
  SEED_PASSWORD: Env.schema.string.optional(),

  // Email (password recovery)
  PASSWORD_RESET_URL: Env.schema.string.optional({ format: 'url', tld: false }),
  MAIL_FROM_ADDRESS: Env.schema.string.optional({ format: 'email' }),
  MAIL_FROM_NAME: Env.schema.string.optional(),
  SMTP_HOST: Env.schema.string.optional(),
  SMTP_PORT: Env.schema.number.optional(),
  SMTP_USERNAME: Env.schema.string.optional(),
  SMTP_PASSWORD: Env.schema.string.optional(),
})
