<template>
  <PlayPauseButton :label :playing :variant @click.prevent="togglePlayback" />
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { requireInjection } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'
import { usePlaybackToggle } from '@/composables/usePlaybackToggle'

import PlayPauseButton from '@/components/layout/app-footer/PlayPauseButton.vue'

defineProps<{ variant: 'plain' | 'filled' }>()

const streamable = requireInjection(CurrentStreamableKey, ref())
const { togglePlayback } = usePlaybackToggle(streamable)

const playing = computed(() => streamable.value?.playback_state === 'Playing')
const isRadio = computed(() => streamable.value?.type === 'radio-stations')

const label = computed(() => {
  if (isRadio.value) {
    return streamable.value?.playback_state === 'Playing' ? t('player.radio.stop') : t('player.radio.start')
  }

  return playing.value ? t('player.pause') : t('player.play_or_resume')
})
</script>
