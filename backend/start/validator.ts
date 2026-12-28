/*
|--------------------------------------------------------------------------
| Validator file
|--------------------------------------------------------------------------
|
| The validator file is used for configuring global transforms for VineJS.
| The transform below converts all VineJS date outputs from JavaScript
| Date objects to Luxon DateTime instances, so that validated dates are
| ready to use with Lucid models and other parts of the app that expect
| Luxon DateTime.
|
*/

import { DateTime } from 'luxon'
import vine, { SimpleMessagesProvider, VineDate } from '@vinejs/vine'

declare module '@vinejs/vine/types' {
  interface VineGlobalTransforms {
    date: DateTime
  }
}

VineDate.transform((value) => DateTime.fromJSDate(value))

/**
 * Messages in the language of the users. API clients that need their own texts
 * can rely on the "rule" and "field" of each error instead.
 */
vine.messagesProvider = new SimpleMessagesProvider({
  required: 'O campo {{ field }} é obrigatório',
  string: 'O campo {{ field }} deve ser um texto',
  number: 'O campo {{ field }} deve ser um número',
  boolean: 'O campo {{ field }} deve ser verdadeiro ou falso',
  array: 'O campo {{ field }} deve ser uma lista',
  object: 'O campo {{ field }} deve ser um objeto',
  email: 'O campo {{ field }} deve ser um email válido',
  regex: 'O formato do campo {{ field }} é inválido',
  enum: 'O valor do campo {{ field }} é inválido',
  min: 'O campo {{ field }} deve ser no mínimo {{ min }}',
  max: 'O campo {{ field }} deve ser no máximo {{ max }}',
  positive: 'O campo {{ field }} deve ser positivo',
  decimal: 'O campo {{ field }} deve ter no máximo 2 casas decimais',
  withoutDecimals: 'O campo {{ field }} deve ser um número inteiro',
  minLength: 'O campo {{ field }} deve ter pelo menos {{ min }} caracteres',
  maxLength: 'O campo {{ field }} deve ter no máximo {{ max }} caracteres',
  distinct: 'O campo {{ field }} não pode ter itens repetidos',
  sameAs: 'O campo {{ field }} deve ser igual ao campo {{ otherField }}',
  isoDate: 'O campo {{ field }} deve ser uma data ISO 8601 válida',
})
