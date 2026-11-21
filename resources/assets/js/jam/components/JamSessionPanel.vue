<template>
  <div class="grid gap-10 @3xl:grid-cols-2 p-6">
    <div class="flex flex-col gap-8">
      <JamInvite :code="session.code" />

      <section class="flex flex-col gap-2">
        <h3 class="text-k-fg-70 uppercase text-sm tracking-wide">What you can do</h3>
        <p class="text-k-fg-70">{{ permissionSummary }}</p>
        <a :href="url('queue')" class="text-k-highlight">Open the shared queue</a>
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
    return 'You are listening along as a guest. Pause to listen on your own, and press play to catch up with the Jam again.'
  }

  if (props.isHost) {
    return 'You are the host: you control playback and the queue.'
  }

  if (props.canControl) {
    return 'The host lets everyone control playback and the queue.'
  }

  const listeningAlone = 'Pausing or skipping makes you listen on your own until you sync again from the player.'

  if (props.canAddToQueue) {
    return `You can add songs to the queue. The host controls playback. ${listeningAlone}`
  }

  return `You are listening along. The host controls playback and the queue. ${listeningAlone}`
})

const runOrReportError = async (action: () => Promise<void>) => {
  try {
    await action()
  } catch (error: unknown) {
    handleHttpError(error)
  }
}

const leaveConfirmation = computed(() =>
  props.isAnonymousGuest ? 'Leave the Jam?' : 'Leave the Jam? Your own queue comes back.',
)

const leave = async (newHostId?: User['id']) => {
  if (await showConfirmDialog(leaveConfirmation.value)) {
    await runOrReportError(() => jamSession.leave(newHostId))
  }
}

const endForEveryone = async () => {
  if (await showConfirmDialog('End the Jam for everyone?')) {
    await runOrReportError(() => jamSession.end())
  }
}
</script>
