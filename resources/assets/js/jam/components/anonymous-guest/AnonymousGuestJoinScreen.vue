<template>
  <div class="flex items-center justify-center min-h-screen my-0 mx-auto flex-col gap-5">
    <AnonymousGuestJoinForm :key="code" :code :name="lastJoinDetails?.name" />

    <button class="text-[.95rem] text-k-fg-70 hover:text-k-fg" type="button" @click.prevent="logInInstead">
      Have an account? Log in
    </button>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { authService } from '@/services/authService'
import { useRouter } from '@/composables/useRouter'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamInviteLink } from '@/jam/utils/inviteLink'

import AnonymousGuestJoinForm from '@/jam/components/anonymous-guest/AnonymousGuestJoinForm.vue'

const { getRouteParam, go } = useRouter()

const lastJoinDetails = anonymousGuestStore.lastJoinDetails
const inviteCode = computed(() => getRouteParam('code')?.toUpperCase())
const code = computed(() => inviteCode.value ?? lastJoinDetails?.code ?? '')

/**
 * Someone who logs in from an invite link comes back to it, which then joins the Jam with their account.
 */
const logInInstead = () => {
  inviteCode.value && authService.setRedirect(jamInviteLink(inviteCode.value))
  go('/')
}
</script>
