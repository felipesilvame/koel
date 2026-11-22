<template>
  <div class="space-y-4">
    <AlertBox type="warning">{{ t('auth.two_factor.enrollment.player_warning') }}</AlertBox>

    <p>{{ t('auth.two_factor.enrollment.scan') }}</p>

    <div v-if="provisioningUri" class="block w-fit rounded-md overflow-hidden bg-white p-2">
      <img :src="qrCodeUrl" :alt="t('auth.two_factor.enrollment.qr_alt')" height="192" width="192" />
    </div>

    <form class="space-y-3 max-w-md mt-6" data-testid="two-factor-enrollment-form" @submit.prevent="handleSubmit">
      <p class="text-[.95rem] text-k-fg-70">{{ t('auth.two_factor.enrollment.enter_code') }}</p>

      <FormRow>
        <OneTimeCodeInput v-model="data.code" @complete="handleSubmit" />
      </FormRow>

      <div class="flex gap-2 mt-6">
        <Btn :disabled="!provisioningUri" type="submit">{{ t('common.actions.confirm') }}</Btn>
        <Btn type="button" variant="neutral" @click.prevent="$emit('cancel')">{{ t('common.actions.cancel') }}</Btn>
      </div>
    </form>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import { useQRCode } from '@vueuse/integrations/useQRCode'
import { t } from '@/i18n'
import { authService } from '@/services/authService'
import { useForm } from '@/composables/useForm'
import { useMessageToaster } from '@/composables/useMessageToaster'

import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import OneTimeCodeInput from '@/components/auth/two-factor/OneTimeCodeInput.vue'
import AlertBox from '@/components/ui/AlertBox.vue'

const emit = defineEmits<{ (e: 'cancel'): void; (e: 'enrolled', codes: string[]): void }>()

const { toastSuccess, toastError } = useMessageToaster()

const provisioningUri = ref('')

const qrCodeUrl = useQRCode(provisioningUri, {
  width: window.devicePixelRatio === 1 ? 192 : 384,
  height: window.devicePixelRatio === 1 ? 192 : 384,
})

onMounted(async () => {
  try {
    const { provisioning_uri } = await authService.enrollTwoFactor()
    provisioningUri.value = provisioning_uri
  } catch {
    toastError(t('auth.two_factor.enrollment.failed'))
    emit('cancel')
  }
})

const { data, handleSubmit } = useForm<{ code: string }>({
  initialValues: { code: '' },
  onSubmit: async ({ code }) => await authService.confirmTwoFactor(code),
  onSuccess: result => {
    toastSuccess(t('auth.two_factor.enrollment.enabled'))
    emit('enrolled', result.recovery_codes)
  },
  onError: () => toastError(t('common.errors.invalid_code')),
})
</script>
