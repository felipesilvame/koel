<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">
        {{ session?.name ?? 'Jam' }}
        <template #meta>
          <span v-if="session">{{ t('features.jam.screen.listening_together') }}</span>
          <span v-else>{{ t('features.jam.screen.intro') }}</span>
        </template>
      </ScreenHeader>
    </template>

    <JamPanel :invite-code />
  </ScreenBase>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { useRouter } from '@/composables/useRouter'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'

import ScreenBase from '@/components/screens/ScreenBase.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import JamPanel from '@/jam/components/JamPanel.vue'

const { getRouteParam, onScreenActivated } = useRouter()
const { toastInfo, toastSuccess } = useMessageToaster()
const { handleHttpError } = useErrorHandler('dialog')

const session = computed(() => jamStore.state.session)
const inviteCode = ref('')

/**
 * Opening an invite link joins right away, unless the user is already in another Jam: then the code waits in
 * the join form for after they leave, so switching Jams stays their call.
 */
const followInviteLink = async () => {
  const code = getRouteParam('code')?.toUpperCase()

  if (!code || session.value?.code === code) {
    return
  }

  inviteCode.value = code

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
