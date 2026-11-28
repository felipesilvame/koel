<template>
  <div class="queue-pane flex flex-col h-full">
    <template v-if="playables.length">
      <div class="flex shrink-0 justify-end px-6 pb-3">
        <Btn class="flex items-center gap-2" rounded size="small" variant="neutral" @click.prevent="clearQueue">
          <ListXIcon :size="16" />
          {{ t('library.list_controls.clear_queue') }}
        </Btn>
      </div>

      <PlayableList
        ref="playableList"
        @reorder="onReorder"
        @press:delete="removeSelected"
        @press:enter="playSelectedPlayable"
      />
    </template>
    <p v-else class="px-6 py-8 text-center text-k-fg-70">{{ t('library.queue.empty') }}</p>
  </div>
</template>

<script lang="ts" setup>
import { ListXIcon } from 'lucide-vue-next'
import { nextTick, toRef, watch } from 'vue'
import { t } from '@/i18n'
import { queueStore } from '@/stores/queueStore'
import { usePlayableList } from '@/composables/usePlayableList'
import { playback } from '@/services/playbackManager'
import { playbackService as queuePlayback } from '@/services/QueuePlaybackService'

import Btn from '@/components/ui/form/Btn.vue'

const { PlayableList, playables, playableList, selectedPlayables } = usePlayableList(
  toRef(queueStore.state, 'playables'),
  { type: 'Queue' },
  { reorderable: true, sortable: false, filterable: false, hasHeader: false },
)

const clearQueue = () => {
  playback().stop()
  queueStore.clear()
}

const onReorder = (target: Playable, placement: Placement) =>
  queueStore.move(selectedPlayables.value, target, placement)

const removeSelected = async () => {
  if (!selectedPlayables.value.length) {
    return
  }

  await queuePlayback.removeFromQueue(selectedPlayables.value)
}

const playSelectedPlayable = () => selectedPlayables.value.length && playback().play(selectedPlayables.value[0])

watch(
  playableList,
  async list => {
    const current = queueStore.current

    if (!list || !current) {
      return
    }

    await nextTick()
    list.scrollToPlayable(current)
  },
  { once: true },
)
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.queue-pane :deep(.song-item) {
  @apply w-full;

  :is(.track-number, .album, .time, .year, .genre, .collaborator, .added-at, .rating, .favorite) {
    @apply hidden;
  }
}
</style>
