<template>
  <div
    :class="{ 'cursor-pointer': streamable }"
    class="mini-player flex flex-1 items-center justify-between gap-4 min-w-0 px-4"
    data-testid="mini-player"
    @click="onBarClick"
  >
    <RadioStationInfo v-if="isRadio" :listen-only @expand="emit('expand')" />
    <SongInfo v-else :listen-only @expand="emit('expand')" />

    <div class="flex items-center gap-4 shrink-0">
      <HookSlot name="footer.extra-controls" />

      <slot name="controls">
        <PlayButton variant="plain" />

        <FooterBtn
          :disabled="isRadio"
          class="next-btn w-12 aspect-square rounded-full text-2xl hover:bg-k-fg-10 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          @click.prevent="playNext"
        >
          <Icon :icon="faStepForward" />
          <span class="sr-only">{{ t('player.next') }}</span>
        </FooterBtn>
      </slot>

      <VolumeSlider />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { faStepForward } from '@fortawesome/free-solid-svg-icons'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { requireInjection } from '@/utils/helpers'
import { isRadioStation } from '@/utils/typeGuards'
import { CurrentStreamableKey } from '@/config/symbols'
import { playback } from '@/services/playbackManager'

import HookSlot from '@/components/utils/HookSlot.vue'
import PlayButton from '@/components/ui/FooterPlayButton.vue'
import VolumeSlider from '@/components/ui/VolumeSlider.vue'
import FooterBtn from '@/components/layout/app-footer/FooterButton.vue'
import SongInfo from '@/components/layout/app-footer/FooterPlayableInfo.vue'
import RadioStationInfo from '@/components/layout/app-footer/FooterRadioStationInfo.vue'

defineProps<{ listenOnly?: boolean }>()
const emit = defineEmits<{ (e: 'expand'): void }>()

const streamable = requireInjection(CurrentStreamableKey, ref())

const isRadio = computed(() => Boolean(streamable.value && isRadioStation(streamable.value)))

const isOnControl = (target: EventTarget | null) =>
  target instanceof Element && Boolean(target.closest('a, button, #volume'))

const onBarClick = (event: MouseEvent) => {
  if (isOnControl(event.target)) {
    return
  }

  emit('expand')
}

const playNext = async () => {
  if (isRadio.value) {
    return
  }

  await playback().playNext()
}
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.next-btn::after {
  content: none;
}
</style>
