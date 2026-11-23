<template>
  <section class="flex flex-col">
    <JamRoomBanner
      v-if="session?.static_jam"
      :description="session.static_jam.description"
      :logo="session.static_jam.logo"
      :name="session.name"
      class="px-6 pt-8"
    />
    <h2 v-else class="px-6 pt-8 text-2xl text-k-fg">{{ session?.name ?? 'Jam' }}</h2>
    <JamPanel />
  </section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { jamStore } from '@/jam/stores/jamStore'

import JamPanel from '@/jam/components/JamPanel.vue'
import JamRoomBanner from '@/jam/components/static/JamRoomBanner.vue'

const session = computed(() => jamStore.state.session)
</script>
