<template>
  <SettingGroup>
    <template #title>{{ t('auth.other_sessions.title') }}</template>
    <template #subtitle>{{ t('auth.other_sessions.description') }}</template>

    <div>
      <Btn type="button" variant="destructive" @click.prevent="logOutOtherSessions">{{
        t('auth.other_sessions.log_out')
      }}</Btn>
    </div>
  </SettingGroup>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { authService } from '@/services/authService'
import { useDialogBox } from '@/composables/useDialogBox'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'

import Btn from '@/components/ui/form/Btn.vue'
import SettingGroup from '@/components/screens/settings/SettingGroup.vue'

const { showConfirmDialog } = useDialogBox()
const { toastSuccess } = useMessageToaster()
const { handleHttpError } = useErrorHandler('dialog')

const logOutOtherSessions = async () => {
  if (!(await showConfirmDialog(t('auth.other_sessions.confirm')))) {
    return
  }

  try {
    await authService.logOutOtherSessions()
    toastSuccess(t('auth.other_sessions.done'))
  } catch (error: unknown) {
    handleHttpError(error)
  }
}
</script>
