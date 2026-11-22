import type { App } from 'vue'
import { watch } from 'vue'
import { Action, Filter } from '@/config/hooks'
import { addAction, addFilter } from '@/hooks'
import { preferenceStore } from '@/stores/preferenceStore'
import type { SupportedLocale } from '@/i18n'
import { i18n, isSupportedLocale } from '@/i18n'
import { rememberLocale, restoreRememberedLocale, showLocale } from '@/i18n/deviceLocale'

import type { PreferenceRow } from '@/components/profile-preferences/PreferencesForm.vue'

import LanguagePreferenceRow from '@/i18n/components/LanguagePreferenceRow.vue'

const switchLocale = (locale: SupportedLocale) => {
  rememberLocale(locale)

  return showLocale(locale)
}

/**
 * Follow the user's language preference once it is known, and remember it on the device. Resolves once the
 * device's last language is loaded, so the app never starts in English for someone who reads Spanish.
 */
export const registerI18n = async () => {
  addAction(Action.APPLICATION_CREATED, (app: App) => app.use(i18n))

  addFilter<PreferenceRow[]>(Filter.PREFERENCE_ROWS, (rows: PreferenceRow[]) => [
    { id: 'locale', component: LanguagePreferenceRow },
    ...rows,
  ])

  watch(
    () => preferenceStore.state.locale,
    locale => isSupportedLocale(locale) && switchLocale(locale),
  )

  await restoreRememberedLocale()
}
