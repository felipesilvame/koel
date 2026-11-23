<template>
  <p class="flex items-center gap-2 text-sm text-k-fg-50">
    <span class="rounded-full border border-k-fg-10 px-2 py-0.5">{{ source }}</span>
    <time v-if="analyzedAt" :datetime="analyzedAt">{{ timeAgo }}</time>
  </p>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { formatTimeAgo } from '@/i18n/formatters'
import type { AudioFeatures } from '@/audio-features/types'

const props = defineProps<{ features: AudioFeatures }>()

const source = computed(() => t(`features.audio_features.sources.${props.features.source}`))
const analyzedAt = computed(() => props.features.analyzed_at)
const timeAgo = computed(() => (analyzedAt.value ? formatTimeAgo(new Date(analyzedAt.value)) : ''))
</script>
