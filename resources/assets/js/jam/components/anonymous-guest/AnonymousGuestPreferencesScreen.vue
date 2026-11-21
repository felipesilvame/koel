<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">
        Preferences
        <template #meta>
          <span>Saved on this device only</span>
        </template>
      </ScreenHeader>
    </template>

    <div class="p-6 flex flex-col gap-10 max-w-4xl">
      <section v-if="currentUser" class="flex items-center gap-4">
        <UserAvatar :user="currentUser" class="w-16" />
        <div>
          <h2 class="text-xl text-k-fg">{{ currentUser.name }}</h2>
          <p class="text-k-fg-70">Listening as a guest, without an account</p>
        </div>
      </section>

      <SettingGroup>
        <template #title>Playback</template>
        <PreferencesForm />
      </SettingGroup>

      <SettingGroup>
        <template #title>Theme</template>
        <ThemeList :themes="builtInThemes" />
      </SettingGroup>
    </div>
  </ScreenBase>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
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
