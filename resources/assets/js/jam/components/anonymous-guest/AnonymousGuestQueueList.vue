<template>
  <ol v-if="playables.length" class="divide-y divide-k-fg-5 lg:px-6 py-2" data-testid="anonymous-guest-queue">
    <AnonymousGuestQueueItem
      v-for="(playable, index) in playables"
      :key="playable.id"
      :playable
      :playing-in-jam="playable.id === jamSongId"
      :position="index + 1"
    />
  </ol>

  <ScreenEmptyState v-else>
    <template #icon>
      <Icon :icon="faListOl" />
    </template>
    {{ t('features.jam.guest.queue_empty') }}
    <span class="block secondary">{{ t('features.jam.guest.queue_hint') }}</span>
  </ScreenEmptyState>
</template>

<script lang="ts" setup>
import { faListOl } from '@fortawesome/free-solid-svg-icons'
import { computed } from 'vue'
import { t } from '@/i18n'
import { queueStore } from '@/stores/queueStore'
import { jamStore } from '@/jam/stores/jamStore'

import ScreenEmptyState from '@/components/ui/ScreenEmptyState.vue'
import AnonymousGuestQueueItem from '@/jam/components/anonymous-guest/AnonymousGuestQueueItem.vue'

const playables = computed(() => queueStore.all)
const jamSongId = computed(() => jamStore.state.playback?.current_song_id ?? null)
</script>
