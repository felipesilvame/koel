import { t } from '@/i18n'
import type { AudioFeatures } from '@/audio-features/types'

/** The dictionaries name the twelve notes from C to B, separated by spaces. */
export const formatMusicalKey = ({ key, mode }: Pick<AudioFeatures, 'key' | 'mode'>) => {
  const note = t('features.audio_features.notes').split(' ')[key]

  if (!note) {
    return t('features.audio_features.not_detected')
  }

  return mode === 1
    ? t('features.audio_features.keys.major', { note })
    : t('features.audio_features.keys.minor', { note })
}
