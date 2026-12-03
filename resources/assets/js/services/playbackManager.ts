import type { QueuePlaybackService } from '@/services/QueuePlaybackService'
import { playbackService as queuePlayback } from '@/services/QueuePlaybackService'
import type { RadioPlaybackService } from '@/services/RadioPlaybackService'
import { playbackService as radioPlayback } from '@/services/RadioPlaybackService'
import type { BasePlaybackService } from '@/services/BasePlaybackService'
import { crossfadeService } from '@/services/crossfadeService'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'

const playbackServiceMap: Record<string, BasePlaybackService> = {
  queue: queuePlayback,
  radio: radioPlayback,
}

let activeType: keyof typeof playbackServiceMap | null = null

export const playbackManager = {
  currentService: null as BasePlaybackService | null,

  /**
   * All services play through the same media element, so only the one being switched away from is
   * deactivated: deactivating an idle service would still pause and unload the element.
   */
  usePlayback(type: keyof typeof playbackServiceMap, mediaElement?: HTMLMediaElement) {
    if (activeType && activeType !== type) {
      playbackServiceMap[activeType].deactivate()
    }

    activeType = type
    this.currentService = applyFilters<BasePlaybackService>(Filter.PLAYBACK_SERVICE, playbackServiceMap[type], type)

    return this.currentService.activate(mediaElement ?? document.querySelector<HTMLMediaElement>('#audio-player')!)
  },

  useQueuePlayback(mediaElement?: HTMLMediaElement) {
    return this.usePlayback('queue', mediaElement)
  },

  useRadioPlayback(mediaElement?: HTMLMediaElement) {
    return this.usePlayback('radio', mediaElement)
  },
}

interface PlaybackTypeMap {
  queue: QueuePlaybackService
  radio: RadioPlaybackService
  current: BasePlaybackService | null
}

export function playback<T extends keyof PlaybackTypeMap = 'queue'>(
  type?: T,
  mediaElement?: HTMLMediaElement,
): PlaybackTypeMap[T] {
  const actualType = (type ?? 'queue') as keyof PlaybackTypeMap

  if (actualType === 'queue') {
    return playbackManager.useQueuePlayback(mediaElement) as PlaybackTypeMap[T]
  } else if (actualType === 'radio') {
    return playbackManager.useRadioPlayback(mediaElement) as PlaybackTypeMap[T]
  } else if (actualType === 'current') {
    return playbackManager.currentService as PlaybackTypeMap[T]
  }

  throw new Error(`Unknown playback type: ${type}`)
}

export const getActiveMedia = (): HTMLMediaElement | null => {
  if (crossfadeService.active && crossfadeService.state) {
    return crossfadeService.state.incomingAudio
  }

  return playback('current')?.media ?? null
}
