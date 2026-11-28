<template>
  <PlayPauseButton :label :playing :variant @click.prevent="toggle" />
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { requireInjection } from '@/utils/helpers'
import { isRadioStation } from '@/utils/typeGuards'
import { CurrentStreamableKey } from '@/config/symbols'
import { playback } from '@/services/playbackManager'
import { jamSession } from '@/jam/services/jamSession'

import PlayPauseButton from '@/components/layout/app-footer/PlayPauseButton.vue'

defineProps<{ variant: 'plain' | 'filled' }>()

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
