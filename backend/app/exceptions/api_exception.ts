import { Exception } from '@adonisjs/core/exceptions'

/**
 * An expected failure whose code and message are safe to show to API clients.
 */
export class ApiException extends Exception {
  constructor(
    status: number,
    code: string,
    message: string,
    readonly details: unknown[] = []
  ) {
    super(message, { status, code })
  }
}
