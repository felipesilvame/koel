import { useIntervalFn } from '@vueuse/core'
import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { logger } from '@/utils/logger'
import { audioFeatureStore } from '@/audio-features/stores/audioFeatureStore'

const REFRESH_INTERVAL_MS = 15_000

/**
 * The audio features of a song, fetched when it changes. While the song is being analyzed they are fetched
 * again from time to time, since the live event goes missing without a realtime connection.
 */
export const useSongAudioFeatures = (song: Ref<Song | undefined>) => {
  const loading = ref(false)

  const features = computed(() => song.value?.audio_features ?? null)
  const status = computed(() => song.value?.analysis_status ?? null)
  const analyzing = computed(() => status.value === 'pending' || status.value === 'processing')

  const refresh = async () => {
    if (!song.value) {
      return
    }

    try {
      await audioFeatureStore.fetchForSong(song.value)
    } catch (error: unknown) {
      logger.error(error)
    }
  }

  const { pause, resume } = useIntervalFn(refresh, REFRESH_INTERVAL_MS, { immediate: false })

  watch(analyzing, isAnalyzing => (isAnalyzing ? resume() : pause()), { immediate: true })

  watch(
    () => song.value?.id,
    async () => {
      loading.value = true
      await refresh()
      loading.value = false
    },
    { immediate: true },
  )

  return {
    features,
    status,
    analyzing,
    loading,
  }
}
