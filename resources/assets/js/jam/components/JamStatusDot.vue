<template>
  <span :class="status" class="dot inline-block w-2 h-2 rounded-full" data-testid="jam-status-dot" />
</template>

<script lang="ts" setup>
import type { JamSyncStatus } from '@/jam/composables/useJamSyncStatus'

defineProps<{ status: JamSyncStatus }>()
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.dot {
  @apply bg-k-success;

  &.syncing {
    @apply bg-k-highlight;
  }

  &.offline,
  &.blocked {
    @apply bg-k-danger;
  }

  &.detached {
    @apply bg-k-fg-50;
  }
}
</style>
