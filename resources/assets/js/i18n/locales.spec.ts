import { readdirSync, readFileSync } from 'node:fs'
import { xor } from 'lodash-es'
import { beforeAll, describe, expect, it } from 'vite-plus/test'
import { i18n, setAppLocale, SUPPORTED_LOCALES } from '@/i18n'
import en from './locales/en'
import es from './locales/es'

const flatten = (messages: object, prefix = ''): [string, string][] =>
  Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'string' ? [[`${prefix}${key}`, value]] : flatten(value, `${prefix}${key}.`),
  )

const placeholdersOf = (message: string) => [...message.matchAll(/\{(\w+)\}/g)].map(([, name]) => name)
const pluralFormsOf = (message: string) => message.split(' | ').length

const english = new Map(flatten(en))
const spanish = flatten(es)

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
  beforeAll(async () => await setAppLocale('es'))

  it('compile in every language', () => {
    expect([...english.keys()].filter(key => !isCompilable(key))).toEqual([])
  })

  it('keep their placeholders in Spanish', () => {
    const mismatched = spanish.filter(
      ([key, message]) => xor(placeholdersOf(message), placeholdersOf(english.get(key) ?? '')).length > 0,
    )

    expect(mismatched).toEqual([])
  })

  it('keep their plural forms in Spanish', () => {
    expect(
      spanish.filter(([key, message]) => pluralFormsOf(message) !== pluralFormsOf(english.get(key) ?? '')),
    ).toEqual([])
  })

  it('have every message a template asks for by key path', () => {
    expect(keypathsInTemplates.filter(keypath => !english.has(keypath))).toEqual([])
  })
})
