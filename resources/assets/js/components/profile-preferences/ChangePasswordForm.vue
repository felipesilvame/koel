<template>
  <form @submit.prevent="handleSubmit">
    <SettingGroup>
      <template #title>{{
        currentUser.has_password ? t('settings.password.change') : t('settings.password.set_title')
      }}</template>

      <AlertBox v-if="currentUser.sso_provider === 'Reverse Proxy'">
        {{ t('settings.password.reverse_proxy') }}
      </AlertBox>

      <div v-else class="space-y-5 max-w-md">
        <FormRow v-if="currentUser.has_password">
          <template #label>{{ t('settings.password.current') }}</template>
          <PasswordField
            v-model="data.current_password"
            autocomplete="current-password"
            data-testid="current-password"
            required
          />
        </FormRow>

        <FormRow>
          <template #label>{{ t('settings.password.new') }}</template>
          <PasswordField
            v-model="data.new_password"
            autocomplete="new-password"
            data-testid="new-password"
            minlength="10"
            required
          />
          <template #help>{{ t('auth.fields.password_help') }}</template>
        </FormRow>
      </div>

      <template v-if="currentUser.sso_provider !== 'Reverse Proxy'" #footer>
        <Btn :disabled="loading" type="submit">{{
          currentUser.has_password ? t('settings.password.update') : t('settings.password.set')
        }}</Btn>
        <span v-if="isDemo" class="text-[.95rem] opacity-70 ml-2">{{ t('settings.demo_not_saved') }}</span>
      </template>
    </SettingGroup>
  </form>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { authService } from '@/services/authService'
import { useAuthorization } from '@/composables/useAuthorization'
import { useForm } from '@/composables/useForm'

import AlertBox from '@/components/ui/AlertBox.vue'
import Btn from '@/components/ui/form/Btn.vue'
import FormRow from '@/components/ui/form/FormRow.vue'
import PasswordField from '@/components/ui/form/PasswordField.vue'
import SettingGroup from '@/components/screens/settings/SettingGroup.vue'

const { currentUser } = useAuthorization()

const isDemo = window.KOEL.is_demo

const { data, loading, handleSubmit } = useForm<{ current_password: string; new_password: string }>({
  initialValues: { current_password: '', new_password: '' },
  toast: {
    loading: t('settings.password.updating'),
    success: t('settings.password.updated'),
  },
  onSubmit: async ({ current_password, new_password }) => {
    if (isDemo) {
      return
    }

    await authService.changePassword(currentUser.value.has_password ? current_password : undefined, new_password)
  },
  onSuccess: () => {
    currentUser.value.has_password = true
    data.current_password = ''
    data.new_password = ''
  },
})
</script>
