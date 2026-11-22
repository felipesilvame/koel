<template>
  <ScreenBase>
    <template #header>
      <ScreenHeader layout="collapsed">
        {{ jamStore.state.session?.name ?? 'Jam' }}
        <template #meta>
          <span>{{ t('features.jam.guest.listening_as', { name: guestName }) }}</span>
        </template>
      </ScreenHeader>
    </template>

    <JamPanel />
  </ScreenBase>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'

import ScreenBase from '@/components/screens/ScreenBase.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import JamPanel from '@/jam/components/JamPanel.vue'

const guestName = computed(() => anonymousGuestStore.state.guest?.name)
</script>
