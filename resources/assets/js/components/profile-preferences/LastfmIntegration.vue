<template>
  <SettingGroup>
    <template #title>
      <span class="inline-flex items-center gap-2">
        <span class="text-(--lastfm-color)">
          <Icon :icon="faLastfm" />
        </span>
        Last.fm
      </span>
    </template>

    <div v-if="useLastfm" data-testid="lastfm-integrated">
      <p>{{ t('settings.lastfm.enabled', { app: appName }) }}</p>
      <p v-if="connected">{{ t('settings.lastfm.connected') }}</p>
      <p v-else>{{ t('settings.lastfm.can_connect') }}</p>
      <i18n-t keypath="settings.lastfm.benefits" scope="global" tag="p">
        <template #app>{{ appName }}</template>
        <template #scrobbling>
          <a
            class="text-k-highlight hover:text-k-fg"
            href="https://www.last.fm/about/trackmymusic"
            rel="noopener"
            target="_blank"
            >{{ t('settings.lastfm.scrobbling') }}</a
          >
        </template>
      </i18n-t>
      <div class="buttons mt-4 space-x-2">
        <Btn variant="ghost" bordered @click.prevent="connect">{{
          connected ? t('common.actions.reconnect') : t('common.actions.connect')
        }}</Btn>
        <Btn variant="ghost" bordered v-if="connected" class="disconnect" @click.prevent="disconnect">{{
          t('common.actions.disconnect')
        }}</Btn>
      </div>
    </div>

    <div v-else data-testid="lastfm-not-integrated">
      <p>
        {{ t('settings.lastfm.not_enabled') }}
        <i18n-t
          v-if="currentUserCan.manageSettings()"
          keypath="settings.lastfm.admin_instruction"
          scope="global"
          tag="span"
          data-testid="lastfm-admin-instruction"
        >
          <template #documentation>
            <a
              class="text-k-highlight hover:text-k-fg"
              href="https://docs.koel.dev/service-integrations#last-fm"
              target="_blank"
              >{{ t('settings.lastfm.documentation') }}</a
            >
          </template>
        </i18n-t>
        <span v-else data-testid="lastfm-user-instruction">{{ t('settings.lastfm.user_instruction') }}</span>
      </p>
    </div>
  </SettingGroup>
</template>

<script lang="ts" setup>
import { faLastfm } from '@fortawesome/free-brands-svg-icons'
import { computed, defineAsyncComponent } from 'vue'
import { t } from '@/i18n'
import { http } from '@/services/http'
import { useAuthorization } from '@/composables/useAuthorization'
import { useThirdPartyServices } from '@/composables/useThirdPartyServices'
import { forceReloadWindow } from '@/utils/helpers'
import { usePolicies } from '@/composables/usePolicies'
import { useBranding } from '@/composables/useBranding'

import SettingGroup from '@/components/screens/settings/SettingGroup.vue'

const Btn = defineAsyncComponent(() => import('@/components/ui/form/Btn.vue'))

const { currentUser } = useAuthorization()
const { currentUserCan } = usePolicies()
const { useLastfm } = useThirdPartyServices()
const { name: appName } = useBranding()

const connected = computed(() => Boolean(currentUser.value.preferences.lastfm_session_key))

/**
 * Connect the current user to Last.fm.
 * This method opens a new window.
 * Koel will reload once the connection is successful.
 * The window is opened before the request so that popup blockers don't stop it.
 */
const connect = async () => {
  const popup = window.open('', '_blank', 'toolbar=no,titlebar=no,location=no,width=1024,height=640')
  const { url } = await http.get<{ url: string }>('lastfm/authorization-url')
  popup?.location.assign(url)
}

const disconnect = async () => {
  await http.delete('lastfm/disconnect')
  forceReloadWindow()
}
</script>

<style lang="postcss" scoped>
section {
  --lastfm-color: #d31f27;
}
</style>
