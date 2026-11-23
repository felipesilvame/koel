<template>
  <dl class="grid grid-cols-3 gap-2">
    <div v-for="fact in facts" :key="fact.label" class="flex flex-col gap-1 rounded-md bg-k-fg-5 p-3">
      <dt class="text-sm text-k-fg-70">{{ fact.label }}</dt>
      <dd class="text-lg leading-tight">{{ fact.value }}</dd>
    </div>
  </dl>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { formatNumber } from '@/i18n/formatters'
import { formatMusicalKey } from '@/audio-features/utils/musicalKey'
import type { AudioFeatures } from '@/audio-features/types'

const props = defineProps<{ features: AudioFeatures }>()

const tempo = computed(() =>
  props.features.tempo > 0
    ? t('features.audio_features.values.bpm', { value: formatNumber(Math.round(props.features.tempo)) })
    : t('features.audio_features.not_detected'),
)

const loudness = computed(() =>
  t('features.audio_features.values.lufs', { value: formatNumber(Math.round(props.features.loudness * 10) / 10) }),
)

const facts = computed(() => [
  { label: t('features.audio_features.metrics.tempo'), value: tempo.value },
  { label: t('features.audio_features.metrics.key'), value: formatMusicalKey(props.features) },
  { label: t('features.audio_features.metrics.loudness'), value: loudness.value },
])
</script>
