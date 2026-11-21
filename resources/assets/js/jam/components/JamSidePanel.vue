<template>
  <section class="flex flex-col">
    <h2 class="px-6 pt-8 text-2xl text-k-fg">{{ jamStore.state.session?.name ?? 'Jam' }}</h2>
    <JamPanel />
  </section>
</template>

<script lang="ts" setup>
import { jamStore } from '@/jam/stores/jamStore'

import JamPanel from '@/jam/components/JamPanel.vue'
</script>
