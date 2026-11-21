<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">
        Current Queue
        <template #meta>
          <span v-if="playables.length">{{ pluralize(playables, 'song') }} · picked by the Jam</span>
        </template>
      </ScreenHeader>
    </template>

    <ol v-if="playables.length" class="divide-y divide-k-fg-5 px-6 py-2" data-testid="anonymous-guest-queue">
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
      Nothing is queued yet.
      <span class="block secondary">Songs show up here as soon as the host queues them.</span>
    </ScreenEmptyState>
  </ScreenBase>
</template>

<script lang="ts" setup>
import { faListOl } from '@fortawesome/free-solid-svg-icons'
import { computed } from 'vue'
import { pluralize } from '@/utils/formatters'
import { queueStore } from '@/stores/queueStore'
import { jamStore } from '@/jam/stores/jamStore'

import ScreenBase from '@/components/screens/ScreenBase.vue'
import ScreenEmptyState from '@/components/ui/ScreenEmptyState.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import AnonymousGuestQueueItem from '@/jam/components/anonymous-guest/AnonymousGuestQueueItem.vue'

const playables = computed(() => queueStore.all)
const jamSongId = computed(() => jamStore.state.playback?.current_song_id ?? null)
</script>
