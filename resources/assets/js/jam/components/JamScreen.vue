<template>
  <ScreenBase>
    <template #header>
      <JamHeader :session>
        <span v-if="session">{{ t('features.jam.screen.listening_together') }}</span>
        <span v-else>{{ t('features.jam.screen.intro') }}</span>
      </JamHeader>
    </template>

    <JamPanel :invite-code="codeToJoin" />
  </ScreenBase>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { useRouter } from '@/composables/useRouter'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { useJamInvite } from '@/jam/composables/useJamInvite'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'

import ScreenBase from '@/components/screens/ScreenBase.vue'
import JamHeader from '@/jam/components/JamHeader.vue'
import JamPanel from '@/jam/components/JamPanel.vue'

const { onScreenActivated } = useRouter()
const { code: inviteCode } = useJamInvite()
const { toastInfo, toastSuccess } = useMessageToaster()
const { handleHttpError } = useErrorHandler('dialog')

const session = computed(() => jamStore.state.session)
const codeToJoin = ref('')

/**
 * Opening an invite link joins right away, unless the user is already in another Jam: then the code waits in
 * the join form for after they leave, so switching Jams stays their call.
 */
const followInviteLink = async () => {
  const code = inviteCode.value

  if (!code || session.value?.code.toLowerCase() === code.toLowerCase()) {
    return
  }

  codeToJoin.value = code

  if (session.value) {
    toastInfo(t('features.jam.join.leave_first'))
    return
  }

  try {
    await jamSession.join(code)
    toastSuccess(t('features.jam.join.joined'))
  } catch (error: unknown) {
    handleHttpError(error)
  }
}

onScreenActivated('Jam', followInviteLink)
</script>
