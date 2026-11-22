<template>
  <form class="license-form flex items-stretch" @submit.prevent="handleSubmit">
    <TextInput
      v-model="data.licenseKey"
      v-koel-focus
      :disabled="loading"
      class="rounded-r-none!"
      name="license"
      :placeholder="t('settings.plus.license_placeholder')"
      required
    />
    <Btn :disabled="loading" class="rounded-l-none!" type="submit">{{ t('settings.plus.activate') }}</Btn>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { plusService } from '@/services/plusService'
import { useDialogBox } from '@/composables/useDialogBox'
import { forceReloadWindow } from '@/utils/helpers'
import { useForm } from '@/composables/useForm'

import Btn from '@/components/ui/form/Btn.vue'
import TextInput from '@/components/ui/form/TextInput.vue'

const { showSuccessDialog } = useDialogBox()

const { data, loading, handleSubmit } = useForm<{ licenseKey: string }>({
  initialValues: {
    licenseKey: '',
  },
  toast: {
    loading: t('settings.plus.activating'),
  },
  onSubmit: async ({ licenseKey }) => await plusService.activateLicense(licenseKey),
  onSuccess: async () => {
    await showSuccessDialog(t('settings.plus.thanks'))
    forceReloadWindow()
  },
})
</script>
