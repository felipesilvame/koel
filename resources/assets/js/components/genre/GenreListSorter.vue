<template>
  <BasicListSorter :field :items :order @sort="sort" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/i18n'

import BasicListSorter from '@/components/ui/BasicListSorter.vue'

withDefaults(
  defineProps<{
    field?: GenreListSortField
    order?: SortOrder
  }>(),
  {
    field: 'name',
    order: 'asc',
  },
)

const emit = defineEmits<{ (e: 'sort', field: GenreListSortField, order: SortOrder): void }>()

const items = computed<{ label: string; field: GenreListSortField }[]>(() => [
  { label: t('library.columns.name'), field: 'name' },
  { label: t('library.sort.song_count'), field: 'song_count' },
])

const sort = (field: GenreListSortField, order: SortOrder) => emit('sort', field, order)
</script>
