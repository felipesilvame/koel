import { t } from '@/i18n'

export const is: SmartPlaylistOperator = {
  operator: 'is',
  get label() {
    return t('playlists.rules.operators.is')
  },
}

export const isNot: SmartPlaylistOperator = {
  operator: 'isNot',
  get label() {
    return t('playlists.rules.operators.is_not')
  },
}

export const contains: SmartPlaylistOperator = {
  operator: 'contains',
  get label() {
    return t('playlists.rules.operators.contains')
  },
}

export const notContain: SmartPlaylistOperator = {
  operator: 'notContain',
  get label() {
    return t('playlists.rules.operators.does_not_contain')
  },
}

export const isBetween: SmartPlaylistOperator = {
  operator: 'isBetween',
  get label() {
    return t('playlists.rules.operators.is_between')
  },
  inputs: 2,
}

export const isGreaterThan: SmartPlaylistOperator = {
  operator: 'isGreaterThan',
  get label() {
    return t('playlists.rules.operators.is_greater_than')
  },
}

export const isLessThan: SmartPlaylistOperator = {
  operator: 'isLessThan',
  get label() {
    return t('playlists.rules.operators.is_less_than')
  },
}

export const beginsWith: SmartPlaylistOperator = {
  operator: 'beginsWith',
  get label() {
    return t('playlists.rules.operators.begins_with')
  },
}

export const endsWith: SmartPlaylistOperator = {
  operator: 'endsWith',
  get label() {
    return t('playlists.rules.operators.ends_with')
  },
}

export const inLast: SmartPlaylistOperator = {
  operator: 'inLast',
  get label() {
    return t('playlists.rules.operators.in_last')
  },
  type: 'number', // overriding
  unit: 'days',
}

export const notInLast: SmartPlaylistOperator = {
  operator: 'notInLast',
  get label() {
    return t('playlists.rules.operators.not_in_last')
  },
  type: 'number', // overriding
  unit: 'days',
}

export default [
  is,
  isNot,
  contains,
  notContain,
  isBetween,
  isGreaterThan,
  isLessThan,
  beginsWith,
  endsWith,
  inLast,
  notInLast,
]
