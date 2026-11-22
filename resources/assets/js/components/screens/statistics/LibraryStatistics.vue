<template>
  <dl class="grid grid-cols-2 md:grid-cols-4 gap-4">
    <StatisticTile
      v-for="statistic in statistics"
      :key="statistic.key"
      :label="labelOf(statistic)"
      :tone="toneOf(statistic)"
      :value="formatAmount(statistic, statistic.value)"
    >
      <dd v-if="statistic.limit" class="flex flex-col gap-1 mt-1">
        <UsageMeter
          :aria-label="labelOf(statistic)"
          :limit="statistic.limit"
          :used="statistic.used ?? statistic.value"
        />
        <span class="text-sm text-k-fg-50">{{
          t('library.statistics.of_limit', { limit: formatAmount(statistic, statistic.limit) })
        }}</span>
      </dd>
    </StatisticTile>
  </dl>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { formatNumber } from '@/i18n/formatters'
import type { MessageKey } from '@/i18n/types'
import { formatBytes } from '@/utils/formatters'
import type { StatisticTileTone } from '@/components/screens/statistics/StatisticTile.vue'

import StatisticTile from '@/components/screens/statistics/StatisticTile.vue'
import UsageMeter from '@/components/ui/UsageMeter.vue'

defineProps<{ statistics: LibraryStatistic[] }>()

const tonesByKey: Record<string, StatisticTileTone> = {
  songs: 'primary',
  albums: 'success',
  artists: 'love',
  podcasts: 'warning',
  episodes: 'warning',
  radio_stations: 'danger',
  storage: 'highlight',
}

const toneOf = (statistic: LibraryStatistic) => tonesByKey[statistic.key] ?? 'highlight'

const labelKeys: Record<string, MessageKey> = {
  songs: 'library.statistics.library.songs',
  albums: 'library.statistics.library.albums',
  artists: 'library.statistics.library.artists',
  podcasts: 'library.statistics.library.podcasts',
  episodes: 'library.statistics.library.episodes',
  radio_stations: 'library.statistics.library.radio_stations',
  storage: 'library.statistics.library.storage',
}

const labelOf = (statistic: LibraryStatistic) =>
  labelKeys[statistic.key] ? t(labelKeys[statistic.key]) : statistic.label

const formatAmount = (statistic: LibraryStatistic, amount: number) =>
  statistic.unit === 'bytes' ? formatBytes(amount) : formatNumber(amount)
</script>
