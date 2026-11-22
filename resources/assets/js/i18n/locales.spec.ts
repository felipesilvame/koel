import { readdirSync, readFileSync } from 'node:fs'
import { xor } from 'lodash-es'
import { beforeAll, describe, expect, it } from 'vite-plus/test'
import { i18n, setAppLocale, SUPPORTED_LOCALES } from '@/i18n'
import en from './locales/en'
import de from './locales/de'
import es from './locales/es'
import fr from './locales/fr'
import italian from './locales/it'
import pt from './locales/pt'
import zh from './locales/zh'

const flatten = (messages: object, prefix = ''): [string, string][] =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value]] : flatten(value, `${prefix}${key}.`),
  )

const placeholdersOf = (message: string) => [...message.matchAll(/\{(\w+)\}/g)].map(([, name]) => name)
const pluralFormsOf = (message: string) => message.split(' | ').length

const english = new Map(flatten(en))
const translations = { es, zh, pt, fr, it: italian, de }

const isCompilable = (key: string) =>
  SUPPORTED_LOCALES.every(locale => {
    try {
      i18n.global.t(key, {}, { locale })

      return true
    } catch {
      return false
    }
  })

const sourceRoot = `${import.meta.dirname}/..`

const keypathsInTemplates = readdirSync(sourceRoot, { recursive: true, encoding: 'utf8' })
  .filter(path => path.endsWith('.vue'))
  .flatMap(path => [...readFileSync(`${sourceRoot}/${path}`, 'utf8').matchAll(/<i18n-t[^>]*?keypath="([^"]+)"/g)])
  .flatMap(([, keypath]) =>
    keypath.includes("'") ? [...keypath.matchAll(/'([^']+)'/g)].map(([, key]) => key) : keypath,
  )

describe('locales', () => {
  beforeAll(async () => {
    for (const locale of SUPPORTED_LOCALES) {
      await setAppLocale(locale)
    }
  })

  it('compile in every language', () => {
    expect([...english.keys()].filter(key => !isCompilable(key))).toEqual([])
  })

  describe.each(Object.entries(translations))('%s', (_locale, messages) => {
    const translated = flatten(messages)

    it('has every message of the English dictionary', () => {
      expect(
        xor(
          [...english.keys()],
          translated.map(([key]) => key),
        ),
      ).toEqual([])
    })

    it('keeps the placeholders', () => {
      const mismatched = translated.filter(
        ([key, message]) => xor(placeholdersOf(message), placeholdersOf(english.get(key) ?? '')).length > 0,
      )

      expect(mismatched).toEqual([])
    })

    it('keeps the plural forms', () => {
      expect(
        translated.filter(([key, message]) => pluralFormsOf(message) !== pluralFormsOf(english.get(key) ?? '')),
      ).toEqual([])
    })
  })

  it('have every message a template asks for by key path', () => {
    expect(keypathsInTemplates.filter(keypath => !english.has(keypath))).toEqual([])
  })
})
