<template>
  <a
    :class="{ active: session, current: isCurrentScreen('Jam') }"
    :href="url('jam')"
    class="jam-link flex items-center gap-3 rounded-md px-4 py-3 bg-k-fg-5 text-k-fg-70 hover:text-k-fg"
  >
    <UsersIcon :size="16" />

    <span class="flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
      {{ session ? session.name : t('features.jam.sidebar.start_or_join') }}
    </span>

    <span v-if="session" class="text-sm" data-testid="jam-online-count" :title="t('features.jam.sidebar.online')">
      {{ onlineCount }}
    </span>
  </a>
</template>

<script lang="ts" setup>
import { UsersIcon } from 'lucide-vue-next'
import { computed } from 'vue'
import { t } from '@/i18n'
import { useRouter } from '@/composables/useRouter'
import { jamStore } from '@/jam/stores/jamStore'

const { isCurrentScreen, url } = useRouter()

const session = computed(() => jamStore.state.session)
const onlineCount = computed(() => {
  if (!session.value) {
    return 0
  }

  const { host_id, participants, static_jam } = session.value
  const alwaysOnlineIds = static_jam ? [] : [host_id]
  const participantIds = new Set([...alwaysOnlineIds, ...participants.map(({ id }) => id)])
  const onlineIds = new Set([...alwaysOnlineIds, ...jamStore.state.onlineParticipantIds])

  return [...onlineIds].filter(id => participantIds.has(id)).length
})
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.jam-link {
  &.active {
    @apply text-k-highlight;
  }

  &.current {
    @apply text-k-fg bg-k-fg-10;
  }
}
</style>
