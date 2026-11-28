<template>
  <PlayPauseButton :label :playing :variant @click.prevent="toggle" />
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { commonStore } from '@/stores/commonStore'
import { queueStore } from '@/stores/queueStore'
import { recentlyPlayedStore } from '@/stores/recentlyPlayedStore'
import { playableStore } from '@/stores/playableStore'
import { useRouter } from '@/composables/useRouter'
import { requireInjection } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'
import { playback } from '@/services/playbackManager'

import PlayPauseButton from '@/components/layout/app-footer/PlayPauseButton.vue'

defineProps<{ variant: 'plain' | 'filled' }>()

const { getCurrentScreen, getRouteParam, go, url } = useRouter()
const streamable = requireInjection(CurrentStreamableKey, ref())

const libraryEmpty = computed(() => commonStore.state.song_count === 0)
const playing = computed(() => streamable.value?.playback_state === 'Playing')
const isRadio = computed(() => streamable.value?.type === 'radio-stations')

const label = computed(() => {
  if (isRadio.value) {
    return streamable.value?.playback_state === 'Playing' ? t('player.radio.stop') : t('player.radio.start')
  }

  return playing.value ? t('player.pause') : t('player.play_or_resume')
})

const initiatePlayback = async () => {
  if (libraryEmpty.value) {
    return
  }

  let playables: Playable[]

  switch (getCurrentScreen()) {
    case 'Album':
      playables = await playableStore.fetchSongsForAlbum(getRouteParam('id')!)
      break
    case 'Artist':
      playables = await playableStore.fetchSongsForArtist(getRouteParam('id')!)
      break
    case 'Playlist':
      playables = await playableStore.fetchForPlaylist(getRouteParam('id')!)
      break
    case 'Favorites':
      playables = await playableStore.fetchFavorites()
      break
    case 'RecentlyPlayed':
      playables = await recentlyPlayedStore.fetch()
      break
    case 'Genre':
      playables = await playableStore.fetchSongsByGenre(getRouteParam('id')!)
      break
    default:
      playables = await queueStore.fetchRandom()
      break
  }

  await playback().queueAndPlay(playables)
  go(url('queue'))
}

const toggle = async () => {
  if (!streamable.value) {
    await initiatePlayback()
    return
  }

  if (isRadio.value) {
    await playback('radio').toggle()
    return
  }

  await playback('queue').toggle()
}
</script>
