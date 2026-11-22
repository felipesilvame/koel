<template>
  <MenuItem>
    {{ t('library.add_to.menu') }}
    <template #subMenuItems>
      <template v-if="queue.length">
        <MenuItem v-if="currentSong" @click="queueAfterCurrent">{{ t('library.add_to.after_current') }}</MenuItem>
        <MenuItem @click="queueToBottom">{{ t('library.add_to.bottom_of_queue') }}</MenuItem>
        <MenuItem @click="queueToTop">{{ t('library.add_to.top_of_queue') }}</MenuItem>
      </template>
      <MenuItem v-else @click="queueToBottom">{{ t('library.add_to.queue') }}</MenuItem>
      <Separator v-if="normalPlaylists.length" />
      <template class="block">
        <ul v-if="normalPlaylists.length" class="scroll-mask-y relative max-h-48 overflow-y-auto">
          <MenuItem v-for="playlist in normalPlaylists" :key="playlist.id" @click="addToExistingPlaylist(playlist)">
            {{ playlist.name }}
          </MenuItem>
        </ul>
      </template>
      <Separator />
      <MenuItem @click="addToNewPlaylist">{{ t('library.add_to.new_playlist') }}</MenuItem>
    </template>
  </MenuItem>
</template>

<script lang="ts" setup>
import { computed, toRef, toRefs } from 'vue'
import { t } from '@/i18n'
import { playlistStore } from '@/stores/playlistStore'
import { queueStore } from '@/stores/queueStore'
import { useContextMenu } from '@/composables/useContextMenu'
import { usePlayableMenuMethods } from '@/composables/usePlayableMenuMethods'

const props = defineProps<{ playables: Playable[] }>()
const { playables } = toRefs(props)

const { MenuItem, Separator, closeContextMenu } = useContextMenu()

const { queueAfterCurrent, queueToBottom, queueToTop, addToExistingPlaylist, addToNewPlaylist } =
  usePlayableMenuMethods(playables, closeContextMenu)

const queue = toRef(queueStore.state, 'playables')
const currentSong = computed(() => queueStore.current)
const normalPlaylists = computed(() => playlistStore.state.playlists.filter(({ is_smart }) => !is_smart))
</script>
