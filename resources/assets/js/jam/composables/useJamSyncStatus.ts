import { computed } from 'vue'
import { jamStore } from '@/jam/stores/jamStore'
import { NUDGE_THRESHOLD_MS } from '@/jam/utils/drift'

export type JamSyncStatus = 'detached' | 'blocked' | 'offline' | 'syncing' | 'synced'

export const useJamSyncStatus = () => {
  const status = computed<JamSyncStatus>(() => {
    if (jamStore.state.detached) {
      return 'detached'
    }

    if (jamStore.state.needsUserGesture) {
      return 'blocked'
    }

    if (jamStore.state.connection !== 'connected') {
      return 'offline'
    }

    const driftMs = jamStore.state.driftMs

    return driftMs !== null && Math.abs(driftMs) > NUDGE_THRESHOLD_MS ? 'syncing' : 'synced'
  })

  return { status }
}
