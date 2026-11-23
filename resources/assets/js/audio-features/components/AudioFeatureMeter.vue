<template>
  <div class="flex flex-col gap-1.5">
    <div class="flex justify-between text-sm">
      <span class="text-k-fg-70">{{ label }}</span>
      <span class="tabular-nums">{{ percentage }}</span>
    </div>
    <div
      :aria-label="label"
      :aria-valuenow="value"
      :aria-valuetext="percentage"
      aria-valuemax="1"
      aria-valuemin="0"
      class="h-1.5 rounded-full bg-k-fg-10 overflow-hidden"
      role="meter"
    >
      <div :style="{ width: `${value * 100}%` }" class="h-full rounded-full bg-k-highlight" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { currentLocale } from '@/i18n'

const props = defineProps<{ label: string; value: number }>()

const percentage = computed(() =>
  new Intl.NumberFormat(currentLocale(), { style: 'percent', maximumFractionDigits: 0 }).format(props.value),
)
</script>
