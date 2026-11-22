import type en from './locales/en'

export type MessageSchema = typeof en

type LeafKeys<Messages, Prefix extends string = ''> = {
  [Key in keyof Messages & string]: Messages[Key] extends string
    ? `${Prefix}${Key}`
    : LeafKeys<Messages[Key], `${Prefix}${Key}.`>
}[keyof Messages & string]

export type MessageKey = LeafKeys<MessageSchema>
