import { createI18n } from 'vue-i18n'
import en from './locales/en'
import type { MessageKey, MessageSchema } from './types'

export const SUPPORTED_LOCALES = ['en', 'es'] as const

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

type NamedValues = Record<string, unknown>

const loadMessages: Record<Exclude<SupportedLocale, 'en'>, () => Promise<{ default: MessageSchema }>> = {
  es: () => import('./locales/es'),
}

const oneOrMany = (count: number, choices: number) => (count === 1 ? 0 : choices - 1)

export const i18n = createI18n<false>({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en },
  pluralRules: { en: oneOrMany, es: oneOrMany },
})

export const currentLocale = () => i18n.global.locale.value

export const isSupportedLocale = (locale: unknown): locale is SupportedLocale =>
  SUPPORTED_LOCALES.includes(locale as SupportedLocale)

const ensureMessagesLoaded = async (locale: SupportedLocale) => {
  if (locale === 'en' || i18n.global.availableLocales.includes(locale)) {
    return
  }

  const { default: messages } = await loadMessages[locale]()

  i18n.global.setLocaleMessage(locale, messages)
}

let requestedLocale: SupportedLocale = 'en'

export const setAppLocale = async (locale: SupportedLocale) => {
  requestedLocale = locale
  await ensureMessagesLoaded(locale)

  if (requestedLocale !== locale) {
    return
  }

  i18n.global.locale.value = locale
  document.documentElement.setAttribute('lang', locale)
}

/**
 * Translate a key of the English dictionary. Templates and computed values that call it follow the
 * current locale; a value computed once at module load does not.
 */
export const t = (key: MessageKey, named: NamedValues = {}) => i18n.global.t(key, named)

/**
 * Translate a `one | many` message, with its `{count}` written the way the current language writes numbers.
 */
export const tc = (key: MessageKey, count: number, named: NamedValues = {}) =>
  i18n.global.t(key, { ...named, count: count.toLocaleString(currentLocale()) }, count)
