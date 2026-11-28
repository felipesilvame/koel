<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">
        {{ t('nav.screens.queue') }}
        <template #meta>
          <span v-if="playables.length">{{ tc('features.jam.guest.queue_summary', playables.length) }}</span>
        </template>
      </ScreenHeader>
    </template>

    <AnonymousGuestQueueList />
  </ScreenBase>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t, tc } from '@/i18n'
import { queueStore } from '@/stores/queueStore'

import ScreenBase from '@/components/screens/ScreenBase.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import AnonymousGuestQueueList from '@/jam/components/anonymous-guest/AnonymousGuestQueueList.vue'

const playables = computed(() => queueStore.all)
</script>
