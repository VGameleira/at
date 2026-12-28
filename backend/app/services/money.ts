/**
 * Monetary values are stored and calculated as integer cents. The API speaks
 * decimal reais, so conversions happen only at the edges.
 */
export const MAX_PRICE = 1_000_000

/**
 * Rounding removes the binary noise of values such as 19.99 * 100. It is exact
 * for inputs with up to two decimal places, which the validators enforce.
 */
export function toCents(amount: number): number {
  return Math.round(amount * 100)
}

export function fromCents(cents: number): number {
  return cents / 100
}
