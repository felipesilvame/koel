<template>
  <FooterBtn
    v-if="jamStore.active"
    :title="description"
    class="flex items-center gap-2"
    data-testid="jam-sync-indicator"
    @click.prevent="onClick"
  >
    <JamStatusDot :status />
    <span class="hidden md:inline text-sm">{{ label }}</span>
    <span class="sr-only">{{ description }}</span>
  </FooterBtn>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRouter } from '@/composables/useRouter'
import { useJamSyncStatus } from '@/jam/composables/useJamSyncStatus'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'

import FooterBtn from '@/components/layout/app-footer/FooterButton.vue'
import JamStatusDot from '@/jam/components/JamStatusDot.vue'

const { go, url } = useRouter()
const { status } = useJamSyncStatus()

const label = computed(() => {
  switch (status.value) {
    case 'detached':
      return 'Not live · Sync'
    case 'blocked':
      return 'Tap to listen'
    case 'offline':
      return 'Jam · no live link'
    case 'syncing':
      return 'Jam · syncing'
    default:
      return jamStore.state.roundTripMs === null ? 'Jam' : `Jam · ${jamStore.state.roundTripMs} ms`
  }
})

const description = computed(() => {
  if (status.value === 'detached') {
    return 'You are listening on your own. Click to sync with the Jam again.'
  }

  const roundTrip = jamStore.state.roundTripMs === null ? 'unknown' : `${jamStore.state.roundTripMs} ms`
  const drift = jamStore.state.driftMs === null ? 'n/a' : `${jamStore.state.driftMs} ms`

  return `Jam sync: ${status.value}. Round trip ${roundTrip}, drift ${drift}.`
})

const onClick = async () => {
  if (status.value === 'detached') {
    await jamSession.goLive()
    return
  }

  if (status.value === 'blocked') {
    await jamPlayer.resumeAfterUserGesture()
    return
  }

  go(url('jam'))
}
</script>
