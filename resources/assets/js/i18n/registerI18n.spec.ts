import { beforeAll, describe, expect, it, vi } from 'vite-plus/test'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'
import { i18n } from '@/i18n'
import { registerI18n } from '@/i18n/registerI18n'
import { defaultPreferences, preferenceStore } from '@/stores/preferenceStore'
import type { PreferenceRow } from '@/components/profile-preferences/PreferencesForm.vue'

describe('registerI18n', () => {
  beforeAll(async () => {
    localStorage.setItem('koel_locale', 'es')
    await registerI18n()
  })

  it('starts in the language last used on this device', () => {
    expect(i18n.global.locale.value).toBe('es')
  })

  it('follows the language preference of the user and remembers it on the device', async () => {
    preferenceStore.init({ ...defaultPreferences, locale: 'en' })

    await vi.waitFor(() => expect(i18n.global.locale.value).toBe('en'))
    expect(localStorage.getItem('koel_locale')).toBe('en')
  })

  it('offers the language among the preferences', () => {
    expect(applyFilters<PreferenceRow[]>(Filter.PREFERENCE_ROWS, []).map(({ id }) => id)).toEqual(['locale'])
  })
})
