<template>
  <div class="flex flex-col gap-4">
    <AudioFeatureMeter v-for="meter in meters" :key="meter.label" :label="meter.label" :value="meter.value" />
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import type { AudioFeatures } from '@/audio-features/types'

import AudioFeatureMeter from '@/audio-features/components/AudioFeatureMeter.vue'

const props = defineProps<{ features: AudioFeatures }>()

const meters = computed(() => [
  { label: t('features.audio_features.metrics.energy'), value: props.features.energy },
  { label: t('features.audio_features.metrics.danceability'), value: props.features.danceability },
  { label: t('features.audio_features.metrics.valence'), value: props.features.valence },
  { label: t('features.audio_features.metrics.acousticness'), value: props.features.acousticness },
  { label: t('features.audio_features.metrics.instrumentalness'), value: props.features.instrumentalness },
  { label: t('features.audio_features.metrics.liveness'), value: props.features.liveness },
  { label: t('features.audio_features.metrics.speechiness'), value: props.features.speechiness },
])
</script>
