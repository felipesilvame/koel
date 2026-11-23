<template>
  <form name="edit-user" data-testid="edit-user-form" @submit.prevent="handleSubmit" @keydown.esc="maybeClose">
    <header>
      <h1>{{ t('settings.users.edit') }}</h1>
    </header>

    <main class="space-y-5">
      <AlertBox v-if="user.sso_provider" type="info">
        {{ t('settings.users.sso', { provider: user.sso_provider }) }}<br />
      </AlertBox>

      <FormRow>
        <template #label>{{ t('settings.users.name') }}</template>
        <TextInput v-model="data.name" v-koel-focus name="name" required />
      </FormRow>
      <FormRow>
        <template #label>{{ t('settings.users.email') }}</template>
        <TextInput v-model="data.email" :readonly="user.sso_provider" name="email" required type="email" />
      </FormRow>
      <FormRow v-if="!user.sso_provider">
        <template #label>{{ t('settings.users.password') }}</template>
        <PasswordField
          v-model="data.password"
          autocomplete="new-password"
          name="password"
          :placeholder="t('settings.users.password_unchanged')"
        />
        <template #help>{{ t('auth.fields.password_help') }}</template>
      </FormRow>
      <RolePicker v-model="data.role" />
      <HookSlot :context="{ user, registerSave }" name="edit-user-form.fields" />
    </main>

    <footer>
      <Btn class="btn-update" :disabled="loading" type="submit">{{ t('common.actions.update') }}</Btn>
      <Btn variant="neutral" class="btn-cancel" @click.prevent="maybeClose">{{ t('common.actions.cancel') }}</Btn>
    </footer>
  </form>
</template>

<script lang="ts" setup>
import { pick } from 'lodash-es'
import { t } from '@/i18n'
import type { UpdateUserData } from '@/stores/userStore'
import { userStore } from '@/stores/userStore'
import { useForm } from '@/composables/useForm'

import Btn from '@/components/ui/form/Btn.vue'
import AlertBox from '@/components/ui/AlertBox.vue'
import TextInput from '@/components/ui/form/TextInput.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import RolePicker from '@/components/user/RolePicker.vue'
import PasswordField from '@/components/ui/form/PasswordField.vue'
import HookSlot from '@/components/utils/HookSlot.vue'

const props = defineProps<{ user: User }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const { user } = props

const close = () => emit('close')

const extraSaves: (() => Promise<unknown>)[] = []
const registerSave = (save: () => Promise<unknown>) => extraSaves.push(save)

const { data, loading, handleSubmit, maybeClose } = useForm<UpdateUserData>({
  initialValues: {
    ...pick(user, 'name', 'email', 'role'),
    password: '',
  },
  toast: {
    loading: t('settings.users.saving'),
    success: t('settings.users.updated'),
  },
  onSubmit: async data => {
    const formattedData = { ...data }

    if (!formattedData.password) {
      delete formattedData.password
    }

    await userStore.update(user, formattedData)
    await Promise.all(extraSaves.map(save => save()))
  },
  onSuccess: close,
  onClose: close,
})
</script>
