<template>
  <div class="flex items-center justify-center min-h-screen my-0 mx-auto flex-col gap-5">
    <AnonymousGuestJoinForm :key="code" :code :name="lastJoinDetails?.name">
      <template v-if="room" #header>
        <JamRoomBanner :description="room.description" :logo="room.logo" :name="room.name" />
        <p v-if="!room.allow_anonymous_guests" class="text-k-fg-70 text-[.95rem]">
          {{ t('features.jam.static.account_needed') }}
        </p>
      </template>
    </AnonymousGuestJoinForm>

    <button class="text-[.95rem] text-k-fg-70 hover:text-k-fg" type="button" @click.prevent="logInInstead">
      {{ t('features.jam.guest.log_in_instead') }}
    </button>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import { t } from '@/i18n'
import { authService } from '@/services/authService'
import { logger } from '@/utils/logger'
import { useRouter } from '@/composables/useRouter'
import { useJamInvite } from '@/jam/composables/useJamInvite'
import { staticJamApi } from '@/jam/services/staticJamApi'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import type { StaticJamPreview } from '@/jam/types'

import AnonymousGuestJoinForm from '@/jam/components/anonymous-guest/AnonymousGuestJoinForm.vue'
import JamRoomBanner from '@/jam/components/static/JamRoomBanner.vue'

const { go } = useRouter()
const { code: inviteCode, isStatic, link: inviteLink } = useJamInvite()

const lastJoinDetails = anonymousGuestStore.lastJoinDetails
const code = computed(() => inviteCode.value ?? lastJoinDetails?.code ?? '')
const room = ref<StaticJamPreview | null>(null)

/** An unknown or closed room has nothing to show: joining it says why. */
const showRoom = async () => {
  room.value = null

  if (!isStatic.value || !inviteCode.value) {
    return
  }

  try {
    room.value = await staticJamApi.fetchPreview(inviteCode.value)
  } catch (error: unknown) {
    logger.warn(error)
  }
}

watch([isStatic, inviteCode], showRoom, { immediate: true })

/**
 * Someone who logs in from an invite link comes back to it, which then joins the Jam with their account.
 */
const logInInstead = () => {
  inviteLink.value && authService.setRedirect(inviteLink.value)
  go('/')
}
</script>
