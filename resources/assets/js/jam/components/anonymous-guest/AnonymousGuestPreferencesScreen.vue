<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">
        {{ t('features.jam.guest.preferences') }}
        <template #meta>
          <span>{{ t('features.jam.guest.saved_on_device') }}</span>
        </template>
      </ScreenHeader>
    </template>

    <div class="p-6 flex flex-col gap-10 max-w-4xl">
      <section v-if="currentUser" class="flex items-center gap-4">
        <UserAvatar :user="currentUser" class="w-16" />
        <div>
          <h2 class="text-xl text-k-fg">{{ currentUser.name }}</h2>
          <p class="text-k-fg-70">{{ t('features.jam.guest.without_account') }}</p>
        </div>
      </section>

      <SettingGroup>
        <template #title>{{ t('features.jam.guest.playback') }}</template>
        <PreferencesForm />
      </SettingGroup>

      <SettingGroup>
        <template #title>{{ t('features.jam.guest.theme') }}</template>
        <ThemeList :themes="builtInThemes" />
      </SettingGroup>
    </div>
  </ScreenBase>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { themeStore } from '@/stores/themeStore'
import { useAuthorization } from '@/composables/useAuthorization'

import PreferencesForm from '@/components/profile-preferences/PreferencesForm.vue'
import ThemeList from '@/components/profile-preferences/theme/ThemeList.vue'
import ScreenBase from '@/components/screens/ScreenBase.vue'
import SettingGroup from '@/components/screens/settings/SettingGroup.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import UserAvatar from '@/components/user/UserAvatar.vue'

const { currentUser } = useAuthorization()

const builtInThemes = computed(() => themeStore.all.filter(({ is_custom }) => !is_custom))
</script>
