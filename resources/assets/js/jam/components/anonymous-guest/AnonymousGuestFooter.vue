<template>
  <footer
    class="flex flex-col shrink-0 relative z-20 bg-k-fg-3 border border-k-fg-5 m-4 md:ml-0 mb-0 rounded-xl overflow-hidden h-k-footer-height pt-(--progress-bar-height)"
    data-testid="anonymous-guest-footer"
  >
    <audio id="audio-player" class="hidden" crossorigin="anonymous" x-webkit-airplay="allow" />
    <AudioPlayer v-show="currentStreamable" class="pointer-events-none" />

    <MiniPlayer listen-only @expand="expand">
      <template #controls>
        <AnonymousGuestPlayButton variant="plain" />
      </template>
    </MiniPlayer>
  </footer>

  <Transition name="full-player">
    <FullPlayer
      v-if="expanded"
      ref="fullPlayer"
      :fullscreen="isFullscreen"
      :next-playable
      listen-only
      @collapse="collapse"
    >
      <template #controls>
        <AnonymousGuestPlayButton variant="filled" />
      </template>
      <template #queue>
        <AnonymousGuestQueueList class="px-4" />
      </template>
    </FullPlayer>
  </Transition>
</template>

<script lang="ts" setup>
import { nextTick, ref, useTemplateRef, watch } from 'vue'
import { requireInjection } from '@/utils/helpers'
import { isAudioContextSupported } from '@/utils/supports'
import { CurrentStreamableKey } from '@/config/symbols'
import { audioService } from '@/services/audioService'
import { playback } from '@/services/playbackManager'
import { volumeNormalizer } from '@/services/volumeNormalizer'
import { preferenceStore } from '@/stores/preferenceStore'
import { useFullPlayer } from '@/composables/useFullPlayer'

import AudioPlayer from '@/components/layout/app-footer/AudioPlayer.vue'
import FullPlayer from '@/components/layout/app-footer/FullPlayer.vue'
import MiniPlayer from '@/components/layout/app-footer/MiniPlayer.vue'
import AnonymousGuestPlayButton from '@/jam/components/anonymous-guest/AnonymousGuestPlayButton.vue'
import AnonymousGuestQueueList from '@/jam/components/anonymous-guest/AnonymousGuestQueueList.vue'

const currentStreamable = requireInjection(CurrentStreamableKey, ref())

const fullPlayer = useTemplateRef('fullPlayer')

const { expanded, isFullscreen, nextPlayable, expand, collapse } = useFullPlayer(fullPlayer)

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
</script>
