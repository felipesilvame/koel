<template>
  <BasicListSorter :items :field :order @sort="sort" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { t } from '@/i18n'

import BasicListSorter from '@/components/ui/BasicListSorter.vue'

withDefaults(
  defineProps<{
    field?: AlbumListSortField
    order?: SortOrder
  }>(),
  {
    field: 'name',
    order: 'asc',
  },
)

const emit = defineEmits<{ (e: 'sort', field: AlbumListSortField, order: SortOrder): void }>()

const items = computed<{ label: string; field: AlbumListSortField }[]>(() => [
  { label: t('library.columns.name'), field: 'name' },
  { label: t('library.columns.artist'), field: 'artist_name' },
  { label: t('library.sort.release_year'), field: 'year' },
  { label: t('library.columns.date_added'), field: 'created_at' },
  { label: t('library.columns.rating'), field: 'rating' },
  { label: t('library.columns.favorite'), field: 'favorite' },
])

const sort = (field: AlbumListSortField, order: SortOrder) => emit('sort', field, order)
</script>
