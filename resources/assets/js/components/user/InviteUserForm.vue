<template>
  <form name="invite-user" novalidate @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>{{ t('settings.users.invite') }}</h1>
    </header>

    <main class="space-y-5">
      <FormRow>
        <template #label>{{ t('settings.users.emails') }}</template>
        <TextArea ref="emailsEl" v-model="data.raw_emails" v-koel-focus class="h-48 min-h-32" name="emails" required />
        <template #help>{{ t('settings.users.emails_help') }}</template>
      </FormRow>
      <RolePicker v-model="data.role" />
    </main>

    <footer>
      <Btn class="btn-add" :disabled="loading" type="submit">{{ t('common.actions.invite') }}</Btn>
      <Btn variant="neutral" class="btn-cancel" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { ref, watch } from 'vue'
import { t } from '@/i18n'
import { invitationService } from '@/services/invitationService'
import { useForm } from '@/composables/useForm'

import Btn from '@/components/ui/form/Btn.vue'
import TextArea from '@/components/ui/form/TextArea.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import RolePicker from '@/components/user/RolePicker.vue'

const emit = defineEmits<{ (e: 'close'): void }>()

const emailsEl = ref<InstanceType<typeof TextArea>>()

let emailEntries: string[] = []

const collectValidEmails = () => {
  const validEmails: string[] = []
  const input = document.createElement('input')
  input.type = 'email'

  emailEntries.forEach(email => {
    input.value = email
    input.checkValidity() && validEmails.push(email)
  })

  return validEmails
}

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useForm<{ raw_emails: string; role: Role }>({
  initialValues: {
    raw_emails: '',
    role: 'user',
  },
  validator: () => {
    const validEmails = collectValidEmails()

    if (validEmails.length !== emailEntries.length) {
      emailsEl.value!.el?.setCustomValidity(t('settings.users.emails_invalid'))
      emailsEl.value!.el?.reportValidity()
      return false
    }

    if (validEmails.length === 0) {
      emailsEl.value!.el?.setCustomValidity(t('settings.users.emails_required'))
      emailsEl.value!.el?.reportValidity()
      return false
    }

    return true
  },
  toast: {
    loading: t('settings.users.sending_invitations'),
    success: t('settings.users.invitations_sent'),
  },
  onSubmit: async ({ role }) => invitationService.invite(collectValidEmails(), role),
  onSuccess: close,
  onClose: close,
})

watch(
  () => data.raw_emails,
  val => {
    emailEntries = val
      .trim()
      .split('\n')
      .map(email => email.trim())
      .filter(Boolean)
    emailEntries = [...new Set(emailEntries)]
  },
)
</script>
