<template>
  <dl class="grid grid-cols-2 md:grid-cols-4 gap-4">
    <StatisticTile
      v-for="figure in figures"
      :key="figure.label"
      :label="figure.label"
      :tone="figure.tone"
      :value="figure.value"
    >
      <dd v-if="figure.note" class="text-sm text-k-fg-50" data-testid="figure-note">{{ figure.note }}</dd>
    </StatisticTile>
  </dl>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t, tc } from '@/i18n'
import { formatNumber } from '@/i18n/formatters'
import { secondsToHumanReadable } from '@/utils/formatters'

import StatisticTile from '@/components/screens/statistics/StatisticTile.vue'

const props = defineProps<{ statistics: ListeningStatistics }>()

const describeChange = (current: number, previous?: number) => {
  if (!previous) {
    return undefined
  }

  const change = Math.round(((current - previous) / previous) * 100)

  return `${change >= 0 ? '+' : '−'}${Math.abs(change)}%`
}

const figures = computed(() => {
  const { summary, previous_summary, discoveries, streak } = props.statistics

  return [
    {
      label: t('library.statistics.summary.plays'),
      tone: 'highlight' as const,
      value: formatNumber(summary.plays),
      note: describeChange(summary.plays, previous_summary?.plays),
    },
    {
      label: t('library.statistics.summary.listening_time'),
      tone: 'success' as const,
      value: secondsToHumanReadable(summary.listening_time),
      note: describeChange(summary.listening_time, previous_summary?.listening_time),
    },
    {
      label: t('library.statistics.summary.songs'),
      tone: 'primary' as const,
      value: formatNumber(summary.song_count),
      note: describeChange(summary.song_count, previous_summary?.song_count),
    },
    {
      label: t('library.statistics.summary.artists'),
      tone: 'love' as const,
      value: formatNumber(summary.artist_count),
      note: describeChange(summary.artist_count, previous_summary?.artist_count),
    },
    {
      label: t('library.statistics.summary.current_streak'),
      tone: 'warning' as const,
      value: tc('common.counts.days', streak.current_days),
    },
    {
      label: t('library.statistics.summary.longest_streak'),
      tone: 'warning' as const,
      value: tc('common.counts.days', streak.longest_days),
    },
    ...(discoveries
      ? [
          {
            label: t('library.statistics.summary.new_songs'),
            tone: 'primary' as const,
            value: formatNumber(discoveries.song_count),
          },
          {
            label: t('library.statistics.summary.new_artists'),
            tone: 'love' as const,
            value: formatNumber(discoveries.artist_count),
          },
        ]
      : []),
  ]
})
</script>
