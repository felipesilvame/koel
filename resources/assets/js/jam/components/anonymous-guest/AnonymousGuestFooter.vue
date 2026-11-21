<template>
  <footer
    class="flex flex-col relative z-20 bg-k-fg-3 border border-k-fg-5 m-4 rounded-xl overflow-hidden h-k-footer-height pt-(--progress-bar-height)"
    data-testid="anonymous-guest-footer"
  >
    <AudioPlayer v-show="currentStreamable" class="pointer-events-none" />

    <div class="relative flex flex-1">
      <AnonymousGuestNowPlaying />

      <div class="flex flex-1 items-center justify-center">
        <AnonymousGuestPlayButton />
      </div>

      <FooterExtraControls />
    </div>
  </footer>
</template>

<script lang="ts" setup>
import { useFullscreen } from '@vueuse/core'
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { eventBus } from '@/utils/eventBus'
import { requireInjection } from '@/utils/helpers'
import { isAudioContextSupported } from '@/utils/supports'
import { CurrentStreamableKey } from '@/config/symbols'
import { audioService } from '@/services/audioService'
import { playback } from '@/services/playbackManager'
import { volumeNormalizer } from '@/services/volumeNormalizer'
import { preferenceStore } from '@/stores/preferenceStore'

import AudioPlayer from '@/components/layout/app-footer/AudioPlayer.vue'
import FooterExtraControls from '@/components/layout/app-footer/FooterExtraControls.vue'
import AnonymousGuestNowPlaying from '@/jam/components/anonymous-guest/AnonymousGuestNowPlaying.vue'
import AnonymousGuestPlayButton from '@/jam/components/anonymous-guest/AnonymousGuestPlayButton.vue'

const currentStreamable = requireInjection(CurrentStreamableKey, ref())

const { toggle: toggleFullscreen } = useFullscreen()

/**
 * The equalizer and the visualizer listen through one audio graph per page. A guest who joins again gets a
 * new audio element, which is routed through the graph that already exists.
 */
const initPlaybackRelatedServices = async () => {
  if (!document.querySelector<HTMLMediaElement>('#audio-player')) {
    await nextTick()
    await initPlaybackRelatedServices()
    return
  }

  const { media } = playback()

  if (!isAudioContextSupported) {
    return
  }

  audioService.context ? audioService.routeElement(media) : audioService.init(media)
  volumeNormalizer.applyToStreamable(currentStreamable.value)
}

watch(preferenceStore.initialized, initialized => initialized && initPlaybackRelatedServices(), { immediate: true })

watch([currentStreamable, () => preferenceStore.normalize_volume], ([streamable]) =>
  volumeNormalizer.applyToStreamable(streamable),
)

eventBus.on('FULLSCREEN_TOGGLE', toggleFullscreen)

onBeforeUnmount(() => eventBus.off('FULLSCREEN_TOGGLE', toggleFullscreen))
</script>
