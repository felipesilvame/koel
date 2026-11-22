<template>
  <div class="flex items-center justify-center h-screen flex-col">
    <div v-if="newEmail" class="w-full sm:w-[320px] p-7 sm:bg-k-fg-10 rounded-lg flex flex-col space-y-5">
      <template v-if="changed">
        <p data-testid="changed">{{ t('auth.email_change.changed', { email: newEmail }) }}</p>
        <Btn class="text-center" href="/" tag="a">{{ t('auth.email_change.go_to_app', { app: appName }) }}</Btn>
      </template>

      <form v-else class="flex flex-col space-y-5" @submit.prevent="confirm">
        <p>{{ t('auth.email_change.confirm', { email: newEmail }) }}</p>
        <Btn :disabled="loading" type="submit">{{ t('common.actions.confirm') }}</Btn>
      </form>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue'
import { t } from '@/i18n'
import { authService } from '@/services/authService'
import { base64Decode } from '@/utils/crypto'
import { logger } from '@/utils/logger'
import { useBranding } from '@/composables/useBranding'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { useRouter } from '@/composables/useRouter'

import Btn from '@/components/ui/form/Btn.vue'

const { getRouteParam } = useRouter()
const { name: appName } = useBranding()
const { handleHttpError } = useErrorHandler('dialog')
const { toastError } = useMessageToaster()

const signedPath = ref('')
const newEmail = ref('')
const changed = ref(false)
const loading = ref(false)

try {
  signedPath.value = base64Decode(decodeURIComponent(getRouteParam('payload')!))
  newEmail.value = new URLSearchParams(signedPath.value.split('?')[1]).get('email') ?? ''
} catch (error: unknown) {
  logger.error(error)
}

if (!newEmail.value) {
  toastError(t('common.errors.invalid_or_expired_link'))
}

const confirm = async () => {
  try {
    loading.value = true
    await authService.confirmEmailChange(signedPath.value)
    changed.value = true
  } catch (error: unknown) {
    handleHttpError(error, {
      403: t('common.errors.invalid_or_expired_link'),
      409: t('auth.email_change.taken'),
    })
  } finally {
    loading.value = false
  }
}
</script>
