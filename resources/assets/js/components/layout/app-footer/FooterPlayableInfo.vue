<template>
  <div :draggable class="song-info flex flex-1 items-center gap-4 min-w-0" @dragstart="onDragStart">
    <button
      :aria-label="t('player.expand')"
      :disabled="!playable"
      class="shrink-0 size-16 rounded-md overflow-hidden bg-k-fg-5 disabled:cursor-default"
      type="button"
      @click="emit('expand')"
    >
      <img :src="cover" alt="" class="size-full object-cover" draggable="false" />
    </button>

    <div v-if="playable" class="flex-1 min-w-0">
      <p class="text-lg text-k-fg truncate">{{ playable.title }}</p>
      <NowPlayingByline :listen-only class="text-base text-k-fg-60" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import isMobile from 'ismobilejs'
import type { Ref } from 'vue'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { getPlayableProp, requireInjection, use } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'
import { useDraggable } from '@/composables/useDragAndDrop'
import { useBranding } from '@/composables/useBranding'

import NowPlayingByline from '@/components/layout/app-footer/NowPlayingByline.vue'

const props = defineProps<{ listenOnly?: boolean }>()
const emit = defineEmits<{ (e: 'expand'): void }>()

const { startDragging } = useDraggable('playables')
const { cover: defaultCover } = useBranding()

const playable = requireInjection<Ref<Playable | undefined>>(CurrentStreamableKey, ref())

const cover = computed(() =>
  playable.value
    ? (getPlayableProp(playable.value, 'album_small_cover', 'episode_image') ?? defaultCover)
    : defaultCover,
)

const draggable = computed(() => Boolean(playable.value) && !props.listenOnly && !isMobile.any)

const onDragStart = (event: DragEvent) => use(playable.value, current => startDragging(event, [current]))
</script>
