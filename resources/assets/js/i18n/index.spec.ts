import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { setAppLocale, t, tc } from '@/i18n'

describe('i18n', () => {
  afterEach(async () => await setAppLocale('en'))

  it('loads a language before switching to it', async () => {
    await setAppLocale('es')

    expect(t('settings.language.label')).toBe('Idioma de la interfaz')
    expect(document.documentElement.lang).toBe('es')
  })

  it('keeps the language chosen last when an earlier one is still loading', async () => {
    vi.resetModules()
    const fresh = await import('@/i18n')

    const stillLoading = fresh.setAppLocale('es')
    await fresh.setAppLocale('en')
    await stillLoading

    expect(fresh.currentLocale()).toBe('en')
  })

  it('picks the singular only for exactly one', () => {
    expect([0, 0.4, 1, 2].map(count => tc('common.counts.minutes', count))).toEqual([
      '0 minutes',
      '0.4 minutes',
      '1 minute',
      '2 minutes',
    ])
  })

  it('writes counts the way the language does', async () => {
    expect(tc('common.counts.songs', 12345)).toBe('12,345 songs')

    await setAppLocale('es')

    expect(tc('common.counts.songs', 12345)).toBe('12.345 canciones')
  })
})
