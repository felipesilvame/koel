<template>
  <template v-if="swReady && hasOfflineCapablePlayables(playables)">
    <Separator />
    <MenuItem @click="toggleOffline">{{
      allCached ? t('library.offline.remove') : t('library.offline.make_available')
    }}</MenuItem>
  </template>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { useContextMenu } from '@/composables/useContextMenu'
import { useOfflinePlayback } from '@/composables/useOfflinePlayback'

const props = defineProps<{
  playables: Playable[]
  collectionName?: string
}>()

const { MenuItem, Separator, trigger } = useContextMenu()
const { swReady, allPlayablesCached, hasOfflineCapablePlayables, togglePlayablesOffline } = useOfflinePlayback()

const allCached = computed(() => allPlayablesCached(props.playables))

const toggleOffline = () =>
  trigger(() => togglePlayablesOffline(props.playables, props.collectionName && `"${props.collectionName}"`))
</script>
