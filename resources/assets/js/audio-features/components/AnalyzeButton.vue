<template>
  <Btn :disabled="disabled || requesting" size="small" variant="ghost" @click.prevent="analyze">
    {{ song.audio_features ? t('features.audio_features.reanalyze') : t('features.audio_features.analyze') }}
  </Btn>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { t } from '@/i18n'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { audioFeatureStore } from '@/audio-features/stores/audioFeatureStore'

import Btn from '@/components/ui/form/Btn.vue'

const props = defineProps<{ song: Song; disabled: boolean }>()

const { handleHttpError } = useErrorHandler()

const requesting = ref(false)

const analyze = async () => {
  requesting.value = true

  try {
    await audioFeatureStore.analyzeSong(props.song)
  } catch (error: unknown) {
    handleHttpError(error)
  } finally {
    requesting.value = false
  }
}
</script>
