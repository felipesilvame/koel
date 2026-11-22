<template>
  <AuthFormCard data-testid="forgot-password-form" @submit="handleSubmit">
    <p class="text-[.95rem] text-k-fg-70 mb-4">{{ t('auth.forgot_password.instructions') }}</p>

    <FormRow>
      <TextInput v-model="data.email" :placeholder="t('auth.fields.email_placeholder')" required type="email" />
    </FormRow>

    <Btn class="w-full" :disabled="loading" type="submit">{{ t('auth.forgot_password.submit') }}</Btn>
    <Btn class="w-full" bordered :disabled="loading" type="button" @click="cancel">{{
      t('common.actions.cancel')
    }}</Btn>
  </AuthFormCard>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { authService } from '@/services/authService'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { useForm } from '@/composables/useForm'

import Btn from '@/components/ui/form/Btn.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import AuthFormCard from '@/components/auth/AuthFormCard.vue'

const emit = defineEmits<{ (e: 'cancel'): void }>()

const { handleHttpError } = useErrorHandler()
const { toastSuccess } = useMessageToaster()

const { data, loading, handleSubmit } = useForm<{ email: string }>({
  initialValues: {
    email: '',
  },
  onSubmit: async ({ email }) => await authService.requestResetPasswordLink(email),
  onSuccess: () => {
    data.email = ''
    toastSuccess(t('auth.forgot_password.sent'))
  },
  onError: error => handleHttpError(error),
})

const cancel = () => {
  data.email = ''
  emit('cancel')
}
</script>
