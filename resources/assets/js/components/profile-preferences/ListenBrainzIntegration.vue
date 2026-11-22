<template>
  <SettingGroup>
    <template #title>
      <span class="inline-flex items-center gap-2">
        <img :src="listenBrainzLogo" alt="" height="20" width="20" />
        ListenBrainz
      </span>
    </template>

    <div v-if="connected" data-testid="listenbrainz-connected">
      <p>{{ t('settings.listenbrainz.connected', { app: appName }) }}</p>
      <div class="mt-4">
        <Btn type="button" variant="ghost" bordered @click.prevent="disconnect">{{
          t('common.actions.disconnect')
        }}</Btn>
      </div>
    </div>

    <form v-else data-testid="listenbrainz-form" @submit.prevent="handleSubmit">
      <i18n-t keypath="settings.listenbrainz.connect_instructions" scope="global" tag="p">
        <template #settings>
          <a
            class="text-k-highlight hover:text-k-fg"
            href="https://listenbrainz.org/settings/"
            rel="noopener"
            target="_blank"
          >
            {{ t('settings.listenbrainz.settings_link') }}
          </a>
        </template>
      </i18n-t>
      <div class="mt-4 flex items-start gap-2 lg:w-1/2">
        <div class="flex-1">
          <PasswordField
            v-model="data.token"
            autocomplete="off"
            name="token"
            :placeholder="t('settings.listenbrainz.token_placeholder')"
            required
          />
        </div>
        <Btn :disabled="loading" type="submit">{{ t('common.actions.connect') }}</Btn>
      </div>
    </form>
  </SettingGroup>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import listenBrainzLogo from '@/../img/logos/listenbrainz.svg'

import { computed } from 'vue'
import { http } from '@/services/http'
import { useAuthorization } from '@/composables/useAuthorization'
import { useBranding } from '@/composables/useBranding'
import { useForm } from '@/composables/useForm'
import { useMessageToaster } from '@/composables/useMessageToaster'

import Btn from '@/components/ui/form/Btn.vue'
import PasswordField from '@/components/ui/form/PasswordField.vue'
import SettingGroup from '@/components/screens/settings/SettingGroup.vue'

const { currentUser } = useAuthorization()
const { name: appName } = useBranding()
const { toastSuccess } = useMessageToaster()

const connected = computed(() => Boolean(currentUser.value.preferences.listenbrainz_token))

const { data, loading, handleSubmit } = useForm<{ token: string }>({
  initialValues: { token: '' },
  toast: {
    loading: t('common.connecting'),
    success: t('settings.listenbrainz.connected_toast'),
  },
  onSubmit: async ({ token }) => {
    await http.post('listenbrainz/token', { token })
    return token
  },
  onSuccess: (token: string) => (currentUser.value.preferences.listenbrainz_token = token),
})

const disconnect = async () => {
  await http.delete('listenbrainz/token')
  currentUser.value.preferences.listenbrainz_token = undefined
  toastSuccess(t('settings.listenbrainz.disconnected_toast'))
}
</script>
