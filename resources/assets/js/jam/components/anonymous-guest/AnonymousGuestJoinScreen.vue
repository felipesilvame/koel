<template>
  <div class="flex items-center justify-center min-h-screen my-0 mx-auto flex-col gap-5">
    <AnonymousGuestJoinForm :key="code" :code :name="lastJoinDetails?.name" :room />

    <button class="text-[.95rem] text-k-fg-70 hover:text-k-fg" type="button" @click.prevent="logInInstead">
      {{ t('features.jam.guest.log_in_instead') }}
    </button>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { t } from '@/i18n'
import { authService } from '@/services/authService'
import { useRouter } from '@/composables/useRouter'
import { useJamInvite } from '@/jam/composables/useJamInvite'
import { useStaticJamPreview } from '@/jam/composables/useStaticJamPreview'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'

import AnonymousGuestJoinForm from '@/jam/components/anonymous-guest/AnonymousGuestJoinForm.vue'

const { go } = useRouter()
const { code: inviteCode, link: inviteLink } = useJamInvite()
const { preview: room } = useStaticJamPreview()

const lastJoinDetails = anonymousGuestStore.lastJoinDetails
const code = computed(() => inviteCode.value ?? lastJoinDetails?.code ?? '')

/**
 * Someone who logs in from an invite link comes back to it, which then joins the Jam with their account.
 */
const logInInstead = () => {
  inviteLink.value && authService.setRedirect(inviteLink.value)
  go('/')
}
</script>
