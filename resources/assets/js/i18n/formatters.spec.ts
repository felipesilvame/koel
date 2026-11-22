import { afterEach, describe, expect, it } from 'vite-plus/test'
import { setAppLocale } from '@/i18n'
import { formatNumber, formatTimeAgo } from '@/i18n/formatters'

describe('i18n formatters', () => {
  const now = new Date('2026-11-21T12:00:00Z').getTime()

  afterEach(async () => await setAppLocale('en'))

  it('describes a past moment in the largest fitting unit', () => {
    expect(formatTimeAgo(new Date('2026-11-18T12:00:00Z'), now)).toBe('3 days ago')
    expect(formatTimeAgo(new Date('2026-11-21T11:59:30Z'), now)).toBe('30 seconds ago')
  })

  it('speaks the current language', async () => {
    await setAppLocale('es')

    expect(formatTimeAgo(new Date('2026-11-18T12:00:00Z'), now)).toBe('hace 3 días')
    expect(formatNumber(12345.5)).toBe('12.345,5')
  })
})
