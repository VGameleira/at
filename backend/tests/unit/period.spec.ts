import { test } from '@japa/runner'
import { resolvePeriod } from '#services/period'

const ZONE = 'America/Sao_Paulo'

test.group('Period', () => {
  test('covers whole days in the business timezone', ({ assert }) => {
    const { from, until } = resolvePeriod({ startDate: '2026-01-01', endDate: '2026-01-31' }, ZONE)
    assert.equal(from!.toISO(), '2026-01-01T03:00:00.000Z')
    assert.equal(until!.toISO(), '2026-02-01T03:00:00.000Z')
  })

  test('respects the offset of a full date and time', ({ assert }) => {
    const { from } = resolvePeriod({ startDate: '2026-01-01T10:00:00Z' }, ZONE)
    assert.equal(from!.toISO(), '2026-01-01T10:00:00.000Z')
  })

  test('accepts the same day as start and end', ({ assert }) => {
    const { from, until } = resolvePeriod({ startDate: '2026-01-01', endDate: '2026-01-01' }, ZONE)
    assert.equal(until!.diff(from!, 'hours').hours, 24)
  })

  test('rejects an end before the start', ({ assert }) => {
    assert.throws(
      () => resolvePeriod({ startDate: '2026-02-01', endDate: '2026-01-01' }, ZONE),
      'Dados inválidos'
    )
  })
})
