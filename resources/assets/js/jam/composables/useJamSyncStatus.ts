import { computed } from 'vue'
import { jamStore } from '@/jam/stores/jamStore'
import { isOutOfSync } from '@/jam/utils/drift'

export type JamSyncStatus = 'detached' | 'blocked' | 'drifted' | 'offline' | 'synced'

export const useJamSyncStatus = () => {
  const status = computed<JamSyncStatus>(() => {
    if (jamStore.state.detached) {
      return 'detached'
    }

    if (jamStore.state.needsUserGesture) {
      return 'blocked'
    }

    const driftMs = jamStore.state.driftMs

    if (driftMs !== null && isOutOfSync(driftMs)) {
      return 'drifted'
    }

    return jamStore.state.connection === 'connected' ? 'synced' : 'offline'
  })

  return { status }
}
