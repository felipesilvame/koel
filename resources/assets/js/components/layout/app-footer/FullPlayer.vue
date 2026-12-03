<template>
  <section
    v-koel-focus
    :aria-label="t('player.now_playing')"
    :class="{ 'hide-controls': controlsHidden }"
    aria-modal="true"
    class="full-player fixed inset-0 z-1000 flex flex-col overflow-hidden bg-k-bg text-k-fg outline-none"
    role="dialog"
    tabindex="-1"
    @contextmenu.prevent="emit('request-menu', $event)"
    @keydown.esc="emit('collapse')"
    @mousemove="showControls"
  >
    <img
      :src="thumbnail"
      alt=""
      class="absolute inset-0 size-full object-cover scale-125 blur-3xl opacity-70 will-change-transform"
    />
    <div class="absolute inset-0 bg-k-bg-60" />

    <header
      class="auto-hide relative grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-x-1 gap-y-2 md:gap-x-3 px-2 md:px-4 pt-4"
    >
      <button
        :aria-label="t('player.collapse')"
        class="col-start-1 row-start-1 justify-self-start p-2 rounded-full text-k-fg-70 hover:text-k-fg hover:bg-k-fg-10"
        type="button"
        @click="emit('collapse')"
      >
        <ChevronDownIcon :size="28" />
      </button>

      <div class="player-tabs col-start-2 row-start-1 min-w-0 overflow-x-auto">
        <div class="flex gap-1 w-max mx-auto" role="tablist">
          <SideSheetTabs v-model="activeTab" :extra-tabs :song-playing shows-queue tooltip-placement="bottom" />
        </div>
      </div>

      <p class="col-start-1 col-span-3 row-start-2 text-center text-lg font-medium text-k-fg">
        {{ heading }}
      </p>

      <button
        v-if="streamable && !fullscreen && !listenOnly"
        :aria-label="t('common.more_actions')"
        class="col-start-3 row-start-1 justify-self-end p-2 rounded-full text-k-fg-70 hover:text-k-fg hover:bg-k-fg-10"
        type="button"
        @click="emit('request-menu', $event)"
      >
        <EllipsisVerticalIcon :size="24" />
      </button>
    </header>

    <div
      class="relative flex flex-1 min-h-0 flex-col items-center justify-end gap-6 w-full max-w-xl mx-auto px-6 pt-8 pb-6"
    >
      <div v-if="showsTabPane" class="relative flex-1 min-h-0 self-stretch -mx-6 overflow-y-auto wrap-anywhere">
        <SideSheetPanes :active-tab :extra-tabs />
        <slot v-if="activeTab === 'Queue'" name="queue">
          <QueuePane />
        </slot>
      </div>

      <template v-else>
        <img
          :src="cover"
          :alt="t('common.cover_image')"
          :style="{ backgroundImage: `url('${thumbnail}')` }"
          class="artwork my-auto aspect-square rounded-lg bg-cover bg-center object-cover shadow-2xl"
        />

        <div class="w-full min-w-0">
          <h2 class="text-3xl md:text-4xl font-bold text-k-fg">
            <MarqueeText :text="title" />
          </h2>
          <NowPlayingByline :listen-only class="mt-2 text-xl text-k-fg-70" />
        </div>
      </template>

      <AudioPlayer
        v-if="streamable && !isRadio"
        v-slot="{ position, duration }"
        :class="listenOnly && 'pointer-events-none'"
        class="seek-bar auto-hide relative w-full"
      >
        <div v-if="duration" class="flex justify-between pt-4 text-sm text-k-fg-70 tabular-nums">
          <span>{{ secondsToHis(position) }}</span>
          <span>{{ secondsToHis(duration) }}</span>
        </div>
      </AudioPlayer>

      <div class="auto-hide flex justify-center w-full">
        <slot name="controls">
          <PlaybackControls class="w-full" />
        </slot>
      </div>
    </div>

    <Transition name="up-next">
      <UpNext v-if="fullscreen && nextPlayable" :playable="nextPlayable" />
    </Transition>
  </section>
</template>

<script lang="ts" setup>
import { useThrottleFn } from '@vueuse/core'
import { ChevronDownIcon, EllipsisVerticalIcon } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { t } from '@/i18n'
import { defineAsyncComponent, getPlayableProp, requireInjection } from '@/utils/helpers'
import { isRadioStation } from '@/utils/typeGuards'
import { secondsToHis } from '@/utils/formatters'
import { CurrentStreamableKey } from '@/config/symbols'
import { useBranding } from '@/composables/useBranding'
import { useSideSheetTabs } from '@/composables/useSideSheetTabs'

import AudioPlayer from '@/components/layout/app-footer/AudioPlayer.vue'
import NowPlayingByline from '@/components/layout/app-footer/NowPlayingByline.vue'
import PlaybackControls from '@/components/layout/app-footer/FooterPlaybackControls.vue'
import QueuePane from '@/components/layout/app-footer/QueuePane.vue'
import MarqueeText from '@/components/ui/MarqueeText.vue'
import SideSheetPanes from '@/components/layout/main-wrapper/side-sheet/SideSheetPanes.vue'
import SideSheetTabs from '@/components/layout/main-wrapper/side-sheet/SideSheetTabs.vue'

const UpNext = defineAsyncComponent(() => import('@/components/layout/app-footer/UpNext.vue'))

const props = defineProps<{ fullscreen: boolean; nextPlayable: Playable | null; listenOnly?: boolean }>()

const emit = defineEmits<{
  (e: 'collapse'): void
  (e: 'request-menu', event: MouseEvent): void
}>()

const CONTROLS_IDLE_MS = 5000

const streamable = requireInjection(CurrentStreamableKey, ref())
const { cover: defaultCover } = useBranding()
const { activeTab, activeTabLabel, songPlaying, extraTabs, showsWithoutSong, showsPanes } = useSideSheetTabs()

const controlsHidden = ref(false)
let hideControlsTimeout: number | undefined

const isRadio = computed(() => Boolean(streamable.value && isRadioStation(streamable.value)))

const showsTabPane = computed(() => {
  if (!activeTab.value) {
    return false
  }

  return activeTab.value === 'Queue' || showsPanes.value
})

const heading = computed(() => (showsTabPane.value ? activeTabLabel.value : t('player.now_playing')))

const resolveCover = (songCoverKey: 'album_cover' | 'album_small_cover') => {
  const current = streamable.value

  if (!current) {
    return defaultCover
  }

  if (isRadioStation(current)) {
    return current.logo ?? defaultCover
  }

  return getPlayableProp(current, songCoverKey, 'episode_image') ?? defaultCover
}

const cover = computed(() => resolveCover('album_cover'))
const thumbnail = computed(() => resolveCover('album_small_cover'))

const title = computed(() => {
  const current = streamable.value

  if (!current) {
    return ''
  }

  return isRadioStation(current) ? current.name : current.title
})

watch(
  [streamable, activeTab],
  ([current, tab]) => {
    if (current || tab === 'Queue' || showsWithoutSong(tab)) {
      return
    }

    activeTab.value = 'Queue'
  },
  { immediate: true },
)

const stopHidingControls = () => window.clearTimeout(hideControlsTimeout)

const hideControlsWhenIdle = () => {
  stopHidingControls()

  hideControlsTimeout = window.setTimeout(() => {
    controlsHidden.value = true
  }, CONTROLS_IDLE_MS)
}

const showControls = useThrottleFn(() => {
  if (!props.fullscreen) {
    return
  }

  controlsHidden.value = false
  hideControlsWhenIdle()
}, 100)

watch(
  () => props.fullscreen,
  fullscreen => {
    controlsHidden.value = false

    if (fullscreen) {
      hideControlsWhenIdle()
      return
    }

    stopHidingControls()
  },
)

onBeforeUnmount(stopHidingControls)
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.artwork {
  width: min(100%, max(8rem, calc(100dvh - 32rem)));
}

.player-tabs {
  :deep(button) {
    @apply shrink-0 h-[38px] rounded-none border-b-2 border-transparent bg-transparent;
  }

  :deep(button.active) {
    @apply border-k-fg;
  }
}

.seek-bar {
  :deep(.track) {
    @apply rounded-full bg-k-fg-20 overflow-hidden;
  }

  :deep(.progress-played) {
    @apply bg-k-fg;
  }
}

.hide-controls {
  @apply cursor-none;

  .auto-hide {
    @apply opacity-0;
    transition: opacity 2s ease-in-out;
  }
}

.full-player-enter-active {
  transition:
    transform 0.45s cubic-bezier(0.32, 0.72, 0, 1),
    opacity 0.2s ease-out;
  will-change: transform, opacity;
}

.full-player-leave-active {
  transition:
    transform 0.35s cubic-bezier(0.32, 0.72, 0, 1),
    opacity 0.35s ease-in;
  will-change: transform, opacity;
  pointer-events: none;
}

.full-player-enter-from,
.full-player-leave-to {
  transform: translateY(100%);
  opacity: 0;
}

.full-player-enter-active .artwork {
  transition: scale 0.45s cubic-bezier(0.32, 0.72, 0, 1);
}

.full-player-leave-active .artwork {
  transition: scale 0.35s cubic-bezier(0.32, 0.72, 0, 1);
}

.full-player-enter-from .artwork,
.full-player-leave-to .artwork {
  scale: 0.8;
}

@media (prefers-reduced-motion: reduce) {
  .full-player-enter-active,
  .full-player-leave-active {
    transition: opacity 0.2s ease;
  }

  .full-player-enter-from,
  .full-player-leave-to {
    transform: none;
  }

  .full-player-enter-from .artwork,
  .full-player-leave-to .artwork {
    scale: none;
  }
}

.up-next-enter-active,
.up-next-leave-active {
  transition: opacity 2s ease;
}

.up-next-enter-from,
.up-next-leave-to {
  opacity: 0;
}
</style>
