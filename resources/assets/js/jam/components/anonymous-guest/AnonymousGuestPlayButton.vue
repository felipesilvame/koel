<template>
  <FooterButton
    class="w-12! rounded-full border-2 border-solid border-k-fg-70 aspect-square transition-transform! hover:scale-125 text-2xl! has-[.icon-play]:indent-[0.23rem]"
    @click.prevent="toggle"
  >
    <Icon v-if="playing" :icon="faPause" />
    <Icon v-else :icon="faPlay" class="icon-play" />
    <span class="sr-only">{{ label }}</span>
  </FooterButton>
</template>

<script lang="ts" setup>
import { faPause, faPlay } from '@fortawesome/free-solid-svg-icons'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { requireInjection } from '@/utils/helpers'
import { isRadioStation } from '@/utils/typeGuards'
import { CurrentStreamableKey } from '@/config/symbols'
import { playback } from '@/services/playbackManager'
import { jamSession } from '@/jam/services/jamSession'

import FooterButton from '@/components/layout/app-footer/FooterButton.vue'

const streamable = requireInjection(CurrentStreamableKey, ref())

const playing = computed(() => streamable.value?.playback_state === 'Playing')
const isRadio = computed(() => Boolean(streamable.value && isRadioStation(streamable.value)))

const label = computed(() => {
  if (!playing.value) {
    return t('features.jam.guest.listen_live')
  }

  return isRadio.value ? t('features.jam.guest.stop_radio') : t('features.jam.guest.pause')
})

/**
 * Pausing a song goes through the Jam's player, which makes the guest listen on their own from there.
 */
const toggle = async () => {
  if (!playing.value) {
    await jamSession.listenLive()
    return
  }

  if (isRadio.value) {
    await playback('radio').stop()
    return
  }

  await playback().pause()
}
</script>
