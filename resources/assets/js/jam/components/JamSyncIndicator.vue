<template>
  <FooterBtn
    v-if="jamStore.active"
    :title="description"
    class="flex items-center gap-2"
    data-testid="jam-sync-indicator"
    @click.prevent="onClick"
  >
    <JamStatusDot :status />
    <span :class="needsAction || 'hidden md:inline'" class="text-sm">{{ label }}</span>
    <span class="sr-only">{{ description }}</span>
  </FooterBtn>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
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
      return t('features.jam.sync.detached')
    case 'blocked':
      return t('features.jam.sync.blocked')
    case 'offline':
      return t('features.jam.sync.offline')
    case 'drifted':
      return t('features.jam.sync.drifted')
    default:
      return jamStore.state.roundTripMs === null
        ? 'Jam'
        : t('features.jam.sync.round_trip', { ms: jamStore.state.roundTripMs })
  }
})

/** Small screens only have room for the dot, unless there is something to tap for. */
const needsAction = computed(() => ['detached', 'blocked', 'drifted'].includes(status.value))

const description = computed(() => {
  if (status.value === 'detached') {
    return t('features.jam.sync.detached_description')
  }

  if (status.value === 'drifted') {
    return t('features.jam.sync.drifted_description')
  }

  const roundTrip =
    jamStore.state.roundTripMs === null
      ? t('features.jam.sync.unknown')
      : t('features.jam.sync.milliseconds', { ms: jamStore.state.roundTripMs })
  const drift =
    jamStore.state.driftMs === null
      ? t('features.jam.sync.not_available')
      : t('features.jam.sync.milliseconds', { ms: jamStore.state.driftMs })

  return t('features.jam.sync.description', {
    status: t(`features.jam.sync.statuses.${status.value}`),
    roundTrip,
    drift,
  })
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

  if (status.value === 'drifted') {
    await jamSession.syncNow()
    return
  }

  go(url('jam'))
}
</script>
