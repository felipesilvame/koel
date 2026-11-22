<template>
  <form name="add-user" @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>{{ t('settings.users.add') }}</h1>
    </header>

    <main class="space-y-5">
      <FormRow>
        <template #label>{{ t('settings.users.name') }}</template>
        <TextInput v-model="data.name" v-koel-focus name="name" required />
      </FormRow>
      <FormRow>
        <template #label>{{ t('settings.users.email') }}</template>
        <TextInput v-model="data.email" name="email" required type="email" />
      </FormRow>
      <FormRow>
        <template #label>{{ t('settings.users.password') }}</template>
        <PasswordField v-model="data.password" autocomplete="new-password" name="password" required />
        <template #help>{{ t('auth.fields.password_help') }}</template>
      </FormRow>
      <RolePicker v-model="data.role" />
    </main>

    <footer>
      <Btn :disabled="loading" class="btn-add" type="submit">{{ t('common.actions.save') }}</Btn>
      <Btn variant="neutral" :disabled="loading" class="btn-cancel" @click.prevent="maybeClose">{{
        t('common.actions.cancel')
      }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import type { CreateUserData } from '@/stores/userStore'
import { userStore } from '@/stores/userStore'
import { useForm } from '@/composables/useForm'

import Btn from '@/components/ui/form/Btn.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import RolePicker from '@/components/user/RolePicker.vue'
import PasswordField from '@/components/ui/form/PasswordField.vue'

const emit = defineEmits<{ (e: 'close'): void }>()

const close = () => emit('close')

const { data, loading, handleSubmit, maybeClose } = useForm<CreateUserData>({
  initialValues: {
    name: '',
    email: '',
    password: '',
    role: 'user',
  },
  toast: {
    loading: t('settings.users.creating'),
    success: (user: User) => t('settings.users.created', { name: user.name }),
  },
  onSubmit: async data => await userStore.store(data),
  onSuccess: close,
  onClose: close,
})
</script>
