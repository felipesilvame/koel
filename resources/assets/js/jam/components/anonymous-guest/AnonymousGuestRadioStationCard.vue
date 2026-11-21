<template>
  <BaseCard :entity="station" layout="full" @dblclick="togglePlay">
    <template #thumbnail>
      <RadioStationThumbnail :station @clicked="togglePlay" />
    </template>
    <template #name>
      <h3 :title="station.name" class="font-medium text-k-fg">{{ station.name }}</h3>
    </template>
    <template #meta>
      <span :title="station.description" class="line-clamp-3">{{ station.description }}</span>
    </template>
  </BaseCard>
</template>

<script lang="ts" setup>
import { playback } from '@/services/playbackManager'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { jamSession } from '@/jam/services/jamSession'

import BaseCard from '@/components/ui/album-artist/AlbumOrArtistCard.vue'
import RadioStationThumbnail from '@/components/radio/RadioStationThumbnail.vue'

const props = defineProps<{ station: RadioStation }>()

const { handleHttpError } = useErrorHandler('toast')

/**
 * Tuning in means listening on their own: the play button in the player brings the guest back to the Jam.
 */
const togglePlay = async () => {
  if (props.station.playback_state === 'Playing') {
    await playback('radio').stop()
    return
  }

  jamSession.listenAlone()

  try {
    await playback('radio').play(props.station)
  } catch (error: unknown) {
    handleHttpError(error)
  }
}
</script>
