<template>
  <BasicListSorter :items :field :order @sort="sort" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/i18n'

import BasicListSorter from '@/components/ui/BasicListSorter.vue'

withDefaults(
  defineProps<{
    field?: PodcastListSortField
    order?: SortOrder
  }>(),
  {
    field: 'last_played_at',
    order: 'asc',
  },
)

const emit = defineEmits<{ (e: 'sort', field: PodcastListSortField, order: SortOrder): void }>()

const items = computed<{ label: string; field: PodcastListSortField }[]>(() => [
  { label: t('library.sort.last_played'), field: 'last_played_at' },
  { label: t('library.sort.subscribed'), field: 'subscribed_at' },
  { label: t('library.columns.title'), field: 'title' },
  { label: t('library.columns.author'), field: 'author' },
])

const sort = (field: PodcastListSortField, order: SortOrder) => emit('sort', field, order)
</script>
