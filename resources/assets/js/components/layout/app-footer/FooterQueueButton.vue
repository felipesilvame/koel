<template>
  <FooterButton
    :class="droppable && 'droppable'"
    class="queue-btn"
    @click.prevent="showQueue"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
    @dragenter.prevent="onDragEnter"
    @dragover.prevent
  >
    <Icon :icon="faListOl" fixed-width />
    <span class="sr-only">{{ t('player.queue.button') }}</span>
  </FooterButton>
</template>

<script setup lang="ts">
import { faListOl } from '@fortawesome/free-solid-svg-icons'
import { ref } from 'vue'
import { t, tc } from '@/i18n'
import { useDroppable } from '@/composables/useDragAndDrop'
import { useRouter } from '@/composables/useRouter'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { queueStore } from '@/stores/queueStore'
import { cache } from '@/services/cache'

import FooterButton from '@/components/layout/app-footer/FooterButton.vue'

const { go, isCurrentScreen, url } = useRouter()
const { toastWarning, toastSuccess } = useMessageToaster()

const { acceptsDrop, resolveDroppedItems } = useDroppable([
  'playables',
  'album',
  'artist',
  'playlist',
  'playlist-folder',
  'browser-media',
])

const droppable = ref(false)

const onDragEnter = (event: DragEvent) => (droppable.value = acceptsDrop(event))
const onDragLeave = (e: DragEvent) => {
  if ((e.currentTarget as Node)?.contains?.(e.relatedTarget as Node)) {
    return
  }

  droppable.value = false
}

const onDrop = async (event: DragEvent) => {
  droppable.value = false

  event.preventDefault()
  const items = (await resolveDroppedItems(event)) || []

  if (items.length) {
    queueStore.queue(items)
    toastSuccess(tc('player.queue.added_items', items.length))
  } else {
    toastWarning(t('player.queue.nothing_to_add'))
  }

  return false
}

const showQueue = () => {
  if (isCurrentScreen('Queue')) {
    go(-1)
    return
  }

  cache.set('scroll-to-current-in-queue', true)
  go(url('queue'))
}
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';
.droppable {
  @apply text-k-highlight scale-125;
}
</style>
