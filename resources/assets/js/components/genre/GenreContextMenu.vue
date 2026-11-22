<template>
  <ul>
    <MenuItem @click="play">{{ t('common.actions.play') }}</MenuItem>
    <MenuItem @click="shuffle">{{ t('common.actions.shuffle') }}</MenuItem>
    <MenuItem @click="queue">{{ t('common.actions.add_to_queue') }}</MenuItem>
  </ul>
</template>

<script lang="ts" setup>
import { toRefs } from 'vue'
import { t, tc } from '@/i18n'
import { useContextMenu } from '@/composables/useContextMenu'
import { playableStore } from '@/stores/playableStore'
import { queueStore } from '@/stores/queueStore'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { usePlayCollection } from '@/composables/usePlayCollection'

const props = defineProps<{ genre: Genre }>()
const { genre } = toRefs(props)

const { MenuItem, trigger } = useContextMenu()
const { toastSuccess } = useMessageToaster()
const { playCollection } = usePlayCollection()

const playSongs = (random: boolean) =>
  trigger(() =>
    playCollection(() => playableStore.fetchSongsByGenre(genre.value, random), {
      emptyMessage: t('library.genres.empty'),
    }),
  )

const play = () => playSongs(false)
const shuffle = () => playSongs(true)

const queue = () =>
  trigger(async () => {
    const songs = await playableStore.fetchSongsByGenre(genre.value)
    queueStore.queue(songs)
    toastSuccess(tc('common.songs_added_to_queue', songs.length))
  })
</script>
