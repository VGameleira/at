import { test } from '@japa/runner'
import { fromCents, MAX_PRICE, toCents } from '#services/money'

test.group('Money', () => {
  test('converts {0} reais to {1} cents')
    .with([
      [0.01, 1],
      [0.07, 7],
      [1.1, 110],
      [19.99, 1999],
      [1.15, 115],
      [MAX_PRICE, 100_000_000],
    ])
    .run(({ assert }, [reais, cents]) => {
      assert.strictEqual(toCents(reais), cents)
      assert.strictEqual(fromCents(cents), reais)
    })

  test('round-trips every cent up to 1000 reais', ({ assert }) => {
    for (let cents = 0; cents <= 100_000; cents++) {
      if (toCents(fromCents(cents)) !== cents) assert.fail(`${cents} cents changed`)
    }
  })
})
