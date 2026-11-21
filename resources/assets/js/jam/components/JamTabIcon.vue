<template>
  <span>
    <UsersIcon :size="18" />
    <JamStatusDot v-if="jamStore.active" :status class="absolute top-2 right-2" />
  </span>
</template>

<script lang="ts" setup>
import { UsersIcon } from 'lucide-vue-next'
import { useJamSyncStatus } from '@/jam/composables/useJamSyncStatus'
import { jamStore } from '@/jam/stores/jamStore'

import JamStatusDot from '@/jam/components/JamStatusDot.vue'

const { status } = useJamSyncStatus()
</script>
