import { afterEach, describe, expect, it } from 'vite-plus/test'
import { setAppLocale, SUPPORTED_LOCALES, t } from '@/i18n'
import { formatMusicalKey } from './musicalKey'

describe('musicalKey', () => {
  afterEach(() => setAppLocale('en'))

  it.each([
    [0, 1, 'C major'],
    [6, 0, 'F♯ minor'],
    [11, 0, 'B minor'],
  ] as const)('names key %d in mode %d', (key, mode, name) => {
    expect(formatMusicalKey({ key, mode })).toBe(name)
  })

  it('names keys the way each language does', async () => {
    await setAppLocale('es')

    expect(formatMusicalKey({ key: 11, mode: 0 })).toBe('Si menor')
  })

  it('says when no key stands out', () => {
    expect(formatMusicalKey({ key: -1, mode: 1 })).toBe('Not detected')
  })

  it.each(SUPPORTED_LOCALES)('has twelve notes in %s', async locale => {
    await setAppLocale(locale)

    expect(t('features.audio_features.notes').split(' ')).toHaveLength(12)
  })
})
