import type { SupportedLocale } from '@/i18n'
import { isSupportedLocale, setAppLocale } from '@/i18n'
import { logger } from '@/utils/logger'

const LOCALE_STORAGE_KEY = 'koel_locale'

const rememberedLocale = () => {
  try {
    const locale = localStorage.getItem(LOCALE_STORAGE_KEY)

    return isSupportedLocale(locale) ? locale : 'en'
  } catch {
    return 'en'
  }
}

export const rememberLocale = (locale: SupportedLocale) => {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {}
}

export const showLocale = async (locale: SupportedLocale) => {
  try {
    await setAppLocale(locale)
  } catch (error: unknown) {
    logger.error('Could not load the language', error)
  }
}

/**
 * Speak the language last used on this device, so screens shown before sign-in (or without one) don't start in
 * English for someone who reads Spanish.
 */
export const restoreRememberedLocale = () => showLocale(rememberedLocale())
