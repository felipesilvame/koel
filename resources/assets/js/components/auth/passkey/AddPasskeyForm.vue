<template>
  <form name="add-passkey" class="md:w-[480px] min-w-full" @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>{{ t('auth.passkey.add') }}</h1>
    </header>

    <main class="space-y-5">
      <FormRow>
        <template #label>{{ t('auth.passkey.name') }}</template>
        <TextInput
          v-model="data.name"
          v-koel-focus
          name="name"
          :placeholder="t('auth.passkey.name_placeholder')"
          required
        />
      </FormRow>

      <template v-if="confirmsWithPassword">
        <FormRow>
          <template #label>{{ t('auth.passkey.your_password') }}</template>
          <PasswordField v-model="data.password" name="password" required />
        </FormRow>

        <TwoFactorChallengeInput v-if="currentUser.two_factor" v-model="data.code">
          <template #totp-label>
            <span class="text-k-fg">{{ t('auth.passkey.totp_code') }}</span>
          </template>
          <template #recovery-label>
            <span class="text-k-fg">{{ t('auth.passkey.recovery_code') }}</span>
          </template>
        </TwoFactorChallengeInput>

        <button
          v-if="hasPasskeys"
          class="text-[.95rem] text-k-highlight hover:text-k-fg"
          type="button"
          @click.prevent="confirmsWithPasskey = true"
        >
          {{ t('auth.passkey.use_passkey') }}
        </button>
      </template>

      <p v-if="confirmsWithPasskey" class="text-[.95rem] text-k-fg-70" data-testid="confirm-with-passkey-note">
        {{ t('auth.passkey.confirm_with_passkey') }}
        <button
          v-if="canUsePassword"
          class="text-k-highlight hover:text-k-fg"
          type="button"
          @click.prevent="confirmsWithPasskey = false"
        >
          {{ t('auth.passkey.use_password') }}
        </button>
      </p>
    </main>

    <footer>
      <Btn type="submit">{{ t('common.actions.add') }}</Btn>
      <Btn type="button" variant="neutral" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import {
  isPasskeyAddressRejected,
  isPasskeyAlreadyOnDevice,
  isPasskeyPromptDismissed,
  passkeyService,
} from '@/services/passkeyService'
import { t } from '@/i18n'
import { userStore } from '@/stores/userStore'
import { eventBus } from '@/utils/eventBus'
import { useDialogBox } from '@/composables/useDialogBox'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useForm } from '@/composables/useForm'
import { useMessageToaster } from '@/composables/useMessageToaster'

import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import PasswordField from '@/components/ui/form/PasswordField.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import TwoFactorChallengeInput from '@/components/auth/two-factor/TwoFactorChallengeInput.vue'

const props = defineProps<{ hasPasskeys: boolean }>()

const emit = defineEmits<{ (e: 'close'): void }>()

const currentUser = userStore.current
const canUsePassword = currentUser.sso_provider !== 'Reverse Proxy' && currentUser.has_password

const confirmsWithPasskey = ref(props.hasPasskeys)
const confirmsWithPassword = computed(() => !confirmsWithPasskey.value && canUsePassword)

const { showErrorDialog } = useDialogBox()
const { handleHttpError } = useErrorHandler('dialog')
const { toastSuccess } = useMessageToaster()

const close = () => emit('close')

const proveIdentity = async ({ password, code }: { password: string; code: string }) => {
  if (confirmsWithPasskey.value) {
    return await passkeyService.confirmIdentity()
  }

  return confirmsWithPassword.value ? { password, code } : {}
}

const { data, handleSubmit, maybeClose } = useForm<{ name: string; password: string; code: string }>({
  initialValues: { name: '', password: '', code: '' },
  validator: ({ name }) => name.trim().length > 0,
  onSubmit: async formData => await passkeyService.add(formData.name.trim(), await proveIdentity(formData)),
  onSuccess: (passkey: Passkey) => {
    eventBus.emit('PASSKEY_ADDED', passkey)
    close()
    toastSuccess(t('auth.passkey.added'))
  },
  onError: (error: unknown) => {
    if (isPasskeyPromptDismissed(error)) {
      return
    }

    if (isPasskeyAlreadyOnDevice(error)) {
      showErrorDialog(t('auth.passkey.already_on_device'))
      return
    }

    if (isPasskeyAddressRejected(error)) {
      showErrorDialog(t('auth.passkey.address_rejected'))
      return
    }

    handleHttpError(error)
  },
  onClose: close,
  discardConfirmation: t('auth.passkey.discard'),
})
</script>
