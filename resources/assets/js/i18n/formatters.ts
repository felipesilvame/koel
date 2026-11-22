import { currentLocale } from '@/i18n'

const RELATIVE_TIME_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
  ['second', 1],
]

export const formatTimeAgo = (date: Date, now = Date.now()) => {
  const seconds = Math.round((date.getTime() - now) / 1000)
  const [unit, unitSeconds] = RELATIVE_TIME_UNITS.find(([, size]) => Math.abs(seconds) >= size) ?? ['second', 1]

  return new Intl.RelativeTimeFormat(currentLocale(), { numeric: 'auto' }).format(
    Math.round(seconds / unitSeconds),
    unit,
  )
}

export const formatNumber = (value: number) => value.toLocaleString(currentLocale())
