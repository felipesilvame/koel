<template>
  <div class="@container">
    <JamSessionPanel
      v-if="session"
      :can-add-to-queue="jamStore.canAddToQueue"
      :can-control="jamStore.canControl"
      :is-anonymous-guest="jamStore.isAnonymousGuest"
      :is-host="jamStore.isHost"
      :online-ids="jamStore.state.onlineParticipantIds"
      :session
    />
    <JamStartPanel v-else :code="inviteCode" />
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { jamStore } from '@/jam/stores/jamStore'

import JamSessionPanel from '@/jam/components/JamSessionPanel.vue'
import JamStartPanel from '@/jam/components/JamStartPanel.vue'

withDefaults(defineProps<{ inviteCode?: string }>(), { inviteCode: '' })

const session = computed(() => jamStore.state.session)
</script>
