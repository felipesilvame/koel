<template>
  <div class="@container">
    <JamSessionPanel
      v-if="session"
      :can-add-to-queue="jamStore.canAddToQueue"
      :can-control="jamStore.canControl"
      :can-edit-room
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
import { staticJamStore } from '@/jam/stores/staticJamStore'

import JamSessionPanel from '@/jam/components/JamSessionPanel.vue'
import JamStartPanel from '@/jam/components/JamStartPanel.vue'

withDefaults(defineProps<{ inviteCode?: string }>(), { inviteCode: '' })

const session = computed(() => jamStore.state.session)

const canEditRoom = computed(() => {
  const room = session.value?.static_jam

  return Boolean(room && !jamStore.isAnonymousGuest && staticJamStore.canEditRoomsOfUser(room.owner_id))
})
</script>
