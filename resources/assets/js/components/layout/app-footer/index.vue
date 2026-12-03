<template>
  <footer
    class="flex flex-col shrink-0 relative m-4 z-20 bg-k-fg-3 border border-k-fg-5 rounded-xl overflow-hidden h-k-footer-height pt-(--progress-bar-height)"
    @contextmenu.prevent="requestContextMenu"
  >
    <audio id="audio-player" class="hidden" crossorigin="anonymous" x-webkit-airplay="allow" />

    <AudioPlayer v-show="currentStreamable" v-slot="{ progress }" :class="isRadio && 'pointer-events-none'">
      <SongWaveform v-if="currentSong" :song="currentSong" :progress />
    </AudioPlayer>

    <MiniPlayer @expand="expand" />
  </footer>

  <Transition name="full-player">
    <FullPlayer
      v-if="expanded"
      ref="fullPlayer"
      :fullscreen="isFullscreen"
      :next-playable
      @collapse="collapse"
      @request-menu="requestContextMenu"
    />
  </Transition>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { isRadioStation, isSong } from '@/utils/typeGuards'
import { isAudioContextSupported } from '@/utils/supports'
import { defineAsyncComponent, requireInjection } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'
import { preferenceStore } from '@/stores/preferenceStore'
import { audioService } from '@/services/audioService'
import { volumeNormalizer } from '@/services/volumeNormalizer'
import { crossfadeService } from '@/services/crossfadeService'
import { playback } from '@/services/playbackManager'
import { useContextMenu } from '@/composables/useContextMenu'
import { useFullPlayer } from '@/composables/useFullPlayer'

import AudioPlayer from '@/components/layout/app-footer/AudioPlayer.vue'
import FullPlayer from '@/components/layout/app-footer/FullPlayer.vue'
import MiniPlayer from '@/components/layout/app-footer/MiniPlayer.vue'
import SongWaveform from '@/components/layout/app-footer/SongWaveform.vue'

const PlayableContextMenu = defineAsyncComponent(() => import('@/components/playable/PlayableContextMenu.vue'))
const RadioStationContextMenu = defineAsyncComponent(() => import('@/components/radio/RadioStationContextMenu.vue'))

const currentStreamable = requireInjection(CurrentStreamableKey, ref())

const fullPlayer = useTemplateRef('fullPlayer')

const { expanded, isFullscreen, nextPlayable, expand, collapse } = useFullPlayer(fullPlayer)
const { openContextMenu } = useContextMenu()

const isRadio = computed(() => Boolean(currentStreamable.value && isRadioStation(currentStreamable.value)))
const currentSong = computed(() =>
  currentStreamable.value && isSong(currentStreamable.value) ? currentStreamable.value : null,
)

const requestContextMenu = (event: MouseEvent) => {
  if (document.fullscreenElement || !currentStreamable.value) {
    return
  }

  if (isRadio.value) {
    openContextMenu<'RADIO_STATION'>(RadioStationContextMenu, event, {
      station: currentStreamable.value as RadioStation,
    })
  } else {
    openContextMenu<'PLAYABLES'>(PlayableContextMenu, event, {
      playables: [currentStreamable.value as Playable],
    })
  }
}

const initPlaybackRelatedServices = async () => {
  const audioElement = document.querySelector<HTMLMediaElement>('#audio-player')

  if (!audioElement) {
    await nextTick()
    await initPlaybackRelatedServices()
    return
  }

  // Defaults to the queue playback over radio playback.
  const playbackService = playback()

  // If audio context is supported, initialize the audio service which handles audio processing (equalizer, etc.)
  if (isAudioContextSupported) {
    audioService.init(playbackService.media)
    volumeNormalizer.applyToStreamable(currentStreamable.value)
  }
}

watch([currentStreamable, () => preferenceStore.normalize_volume], ([streamable]) => {
  if (crossfadeService.active) {
    return
  }

  volumeNormalizer.applyToStreamable(streamable)
})

watch(
  preferenceStore.initialized,
  async initialized => {
    if (!initialized) {
      return
    }

    await initPlaybackRelatedServices()
  },
  { immediate: true },
)
</script>

<style lang="postcss" scoped>
footer {
  box-shadow: 0 0 30px 20px rgba(0, 0, 0, 0.2);
}
</style>
