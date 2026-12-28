import app from '@adonisjs/core/services/app'
import { errors as authErrors } from '@adonisjs/auth'
import { errors as limiterErrors } from '@adonisjs/limiter'
import { errors as lucidErrors } from '@adonisjs/lucid'
import { errors as vineErrors } from '@vinejs/vine'
import { errors as httpErrors, type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import { ApiException } from '#exceptions/api_exception'

type ErrorResponse = {
  status: number
  code: string
  message: string
  details?: unknown[]
}

const CLIENT_ERRORS: Record<number, Omit<ErrorResponse, 'status'>> = {
  400: { code: 'BAD_REQUEST', message: 'Requisição inválida' },
  413: { code: 'PAYLOAD_TOO_LARGE', message: 'O corpo da requisição é grande demais' },
  415: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Tipo de conteúdo não suportado' },
}

function isUniqueViolation(error: unknown): error is Error {
  return error instanceof Error && 'code' in error && error.code === 'SQLITE_CONSTRAINT_UNIQUE'
}

export default class HttpExceptionHandler extends ExceptionHandler {
  protected debug = !app.inProduction

  /**
   * Converts every failure to the same JSON structure. Anything not listed
   * here is unexpected and never has its message exposed.
   */
  #toErrorResponse(error: unknown): ErrorResponse {
    if (error instanceof ApiException) {
      return {
        status: error.status,
        code: error.code!,
        message: error.message,
        details: error.details,
      }
    }
    if (error instanceof vineErrors.E_VALIDATION_ERROR) {
      return {
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        details: error.messages,
      }
    }
    if (error instanceof authErrors.E_INVALID_CREDENTIALS) {
      return { status: 401, code: 'INVALID_CREDENTIALS', message: 'Email ou senha inválidos' }
    }
    if (error instanceof authErrors.E_UNAUTHORIZED_ACCESS) {
      return { status: 401, code: 'UNAUTHENTICATED', message: 'Autenticação necessária' }
    }
    if (error instanceof limiterErrors.E_TOO_MANY_REQUESTS) {
      return {
        status: 429,
        code: 'TOO_MANY_REQUESTS',
        message: 'Muitas tentativas. Tente novamente mais tarde',
      }
    }
    if (error instanceof lucidErrors.E_ROW_NOT_FOUND) {
      return { status: 404, code: 'NOT_FOUND', message: 'Recurso não encontrado' }
    }
    if (error instanceof httpErrors.E_ROUTE_NOT_FOUND) {
      return { status: 404, code: 'ROUTE_NOT_FOUND', message: 'Rota não encontrada' }
    }

    /**
     * Relying on the unique index, instead of a previous lookup, keeps the
     * check correct under concurrent requests.
     */
    if (isUniqueViolation(error)) {
      return error.message.includes('.email')
        ? { status: 409, code: 'EMAIL_ALREADY_IN_USE', message: 'Este email já está em uso' }
        : { status: 409, code: 'CONFLICT', message: 'O recurso já existe' }
    }

    const { status } = this.toHttpError(error)
    if (CLIENT_ERRORS[status]) {
      return { status, ...CLIENT_ERRORS[status] }
    }
    return { status: 500, code: 'INTERNAL_ERROR', message: 'Erro interno do servidor' }
  }

  async handle(error: unknown, ctx: HttpContext) {
    const { status, code, message, details = [] } = this.#toErrorResponse(error)

    if (error instanceof limiterErrors.E_TOO_MANY_REQUESTS) {
      const headers = error.headers ?? error.getDefaultHeaders()
      Object.entries(headers).forEach(([name, value]) => ctx.response.header(name, value))
    }

    /**
     * Outside of production, unexpected errors include their message to speed
     * up development. The stack trace goes to the logs only.
     */
    const debugDetails =
      status === 500 && this.isDebuggingEnabled(ctx) && error instanceof Error
        ? [{ message: error.message }]
        : details

    return ctx.response.status(status).send({ error: { code, message, details: debugDetails } })
  }

  async report(error: unknown, ctx: HttpContext) {
    /** Expected failures are part of the API contract, not incidents. */
    if (this.#toErrorResponse(error).status < 500) {
      return
    }
    return super.report(error, ctx)
  }
}
