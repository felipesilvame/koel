<template>
  <ul>
    <MenuItem v-if="isForSingleFolder" @click="openFolder">{{ t('common.actions.open') }}</MenuItem>
    <MenuItem @click="play">{{ t('common.actions.play') }}</MenuItem>
    <MenuItem @click="shuffle">{{ t('common.actions.shuffle') }}</MenuItem>
    <MenuItem @click="queue">{{ t('common.actions.add_to_queue') }}</MenuItem>
  </ul>
</template>

<script lang="ts" setup>
import { computed, onMounted, toRefs } from 'vue'
import { t, tc } from '@/i18n'
import { useRouter } from '@/composables/useRouter'
import { useContextMenu } from '@/composables/useContextMenu'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { queueStore } from '@/stores/queueStore'
import { playableStore } from '@/stores/playableStore'
import { mediaBrowser } from '@/services/mediaBrowser'
import { usePlayCollection } from '@/composables/usePlayCollection'

const props = defineProps<{ items: Array<Folder | Song> }>()
const { items } = toRefs(props)

const { MenuItem, trigger } = useContextMenu()
const { go, url } = useRouter()
const { toastWarning, toastSuccess } = useMessageToaster()
const { playCollection } = usePlayCollection()

const isForSingleFolder = computed(() => items.value?.length === 1 && items.value[0].type === 'folders')

let references: MediaReference[]

const openFolder = () => trigger(async () => go(url('media-browser', { folder: (items.value[0] as Folder).id })))

// folder shuffling has already been done server-side, but local songs shuffling is still needed.
const playSongs = (shuffle: boolean) =>
  trigger(() =>
    playCollection(() => playableStore.resolveSongsFromMediaReferences(references, shuffle), {
      shuffle,
      emptyMessage: t('common.nothing_to_play'),
    }),
  )

const play = () => playSongs(false)
const shuffle = () => playSongs(true)

const queue = () =>
  trigger(async () => {
    const songs = await playableStore.resolveSongsFromMediaReferences(references)

    if (songs.length) {
      queueStore.queue(songs)
      toastSuccess(tc('common.songs_added_to_queue', songs.length))
    } else {
      toastWarning(t('common.nothing_to_queue'))
    }
  })

onMounted(() => {
  references = mediaBrowser.extractMediaReferences(items.value)
})
</script>
