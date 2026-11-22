<template>
  <div class="grid gap-10 @3xl:grid-cols-2 p-6">
    <div class="flex flex-col gap-8">
      <JamInvite :code="session.code" />

      <section class="flex flex-col gap-2">
        <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">{{ t('features.jam.permissions.title') }}</h3>
        <p class="text-k-fg-70">{{ permissionSummary }}</p>
        <a :href="url('queue')" class="text-k-highlight">{{ t('features.jam.permissions.open_queue') }}</a>
      </section>

      <JamParticipantList :manageable="isHost" :online-ids :participants="session.participants" />
    </div>

    <div class="flex flex-col gap-8">
      <JamSettingsForm v-if="isHost" :key="session.id" :session />
      <JamLeaveControls :is-host :participants="session.participants" @end="endForEveryone" @leave="leave" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { useRouter } from '@/composables/useRouter'
import { useDialogBox } from '@/composables/useDialogBox'
import { useErrorHandler } from '@/composables/useErrorHandler'
import type { JamSession } from '@/jam/types'
import { jamSession } from '@/jam/services/jamSession'

import JamInvite from '@/jam/components/JamInvite.vue'
import JamLeaveControls from '@/jam/components/JamLeaveControls.vue'
import JamParticipantList from '@/jam/components/JamParticipantList.vue'
import JamSettingsForm from '@/jam/components/JamSettingsForm.vue'

const props = defineProps<{
  session: JamSession
  onlineIds: User['id'][]
  isHost: boolean
  isAnonymousGuest: boolean
  canControl: boolean
  canAddToQueue: boolean
}>()

const { url } = useRouter()
const { showConfirmDialog } = useDialogBox()
const { handleHttpError } = useErrorHandler('dialog')

const permissionSummary = computed(() => {
  if (props.isAnonymousGuest) {
    return t('features.jam.permissions.anonymous_guest')
  }

  if (props.isHost) {
    return t('features.jam.permissions.host')
  }

  if (props.canControl) {
    return t('features.jam.permissions.control')
  }

  const listeningAlone = t('features.jam.permissions.listening_alone')

  if (props.canAddToQueue) {
    return `${t('features.jam.permissions.queue')} ${listeningAlone}`
  }

  return `${t('features.jam.permissions.listen')} ${listeningAlone}`
})

const runOrReportError = async (action: () => Promise<void>) => {
  try {
    await action()
  } catch (error: unknown) {
    handleHttpError(error)
  }
}

const leaveConfirmation = computed(() =>
  props.isAnonymousGuest ? t('features.jam.leave.confirm') : t('features.jam.leave.confirm_with_queue'),
)

const leave = async (newHostId?: User['id']) => {
  if (await showConfirmDialog(leaveConfirmation.value)) {
    await runOrReportError(() => jamSession.leave(newHostId))
  }
}

const endForEveryone = async () => {
  if (await showConfirmDialog(t('features.jam.leave.confirm_end'))) {
    await runOrReportError(() => jamSession.end())
  }
}
</script>
