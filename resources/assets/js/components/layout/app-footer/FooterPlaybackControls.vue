<template>
  <div class="playback-controls flex flex-col justify-center">
    <div class="flex items-center justify-between gap-4">
      <FavoriteButton
        v-if="streamable"
        :favorite="streamable.favorite"
        class="text-2xl"
        size="md"
        @toggle="toggleFavorite"
      />

      <button v-else type="button" />
      <!-- a placeholder to maintain the asymmetric layout -->

      <FooterBtn
        :class="isRadio && 'pointer-events-none opacity-30 cursor-not-allowed'"
        class="text-4xl"
        @click.prevent="playPrev"
      >
        <Icon :icon="faStepBackward" />
        <span class="sr-only">{{ t('player.previous') }}</span>
      </FooterBtn>

      <PlayButton variant="filled" />

      <FooterBtn
        :class="isRadio && 'pointer-events-none opacity-30 cursor-not-allowed'"
        class="text-4xl"
        @click.prevent="playNext"
      >
        <Icon :icon="faStepForward" />
        <span class="sr-only">{{ t('player.next') }}</span>
      </FooterBtn>

      <RepeatModeSwitch :class="isRadio && 'pointer-events-none opacity-30 cursor-not-allowed'" class="scale-150" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { faStepBackward, faStepForward } from '@fortawesome/free-solid-svg-icons'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { requireInjection } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'
import { playableStore } from '@/stores/playableStore'
import { playback } from '@/services/playbackManager'
import { radioStationStore } from '@/stores/radioStationStore'

import RepeatModeSwitch from '@/components/ui/RepeatModeSwitch.vue'
import PlayButton from '@/components/ui/FooterPlayButton.vue'
import FooterBtn from '@/components/layout/app-footer/FooterButton.vue'
import FavoriteButton from '@/components/ui/FavoriteButton.vue'

const streamable = requireInjection(CurrentStreamableKey, ref())

const isRadio = computed(() => streamable.value?.type === 'radio-stations')

const playPrev = async () => isRadio.value || (await playback().playPrev())
const playNext = async () => isRadio.value || (await playback().playNext())

const toggleFavorite = () => {
  if (isRadio.value) {
    radioStationStore.toggleFavorite(streamable.value as RadioStation)
  } else {
    playableStore.toggleFavorite(streamable.value as Playable)
  }
}
</script>
