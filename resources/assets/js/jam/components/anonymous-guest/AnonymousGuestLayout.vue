<template>
  <template v-if="layout === ANONYMOUS_GUEST_LAYOUT">
    <AnonymousGuestShell v-if="guest" />
    <AnonymousGuestJoinScreen v-else />
  </template>
</template>

<script lang="ts" setup>
import { computed, watch } from 'vue'
import { useRouter } from '@/composables/useRouter'
import { defineAsyncComponent } from '@/utils/helpers'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { ANONYMOUS_GUEST_LAYOUT } from '@/jam/utils/anonymousGuestLayout'

const AnonymousGuestJoinScreen = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestJoinScreen.vue'),
)
const AnonymousGuestShell = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestShell.vue'),
)

defineProps<{ layout: string }>()

const { go, url } = useRouter()

const guest = computed(() => anonymousGuestStore.state.guest)

/** Only the invite link's route keeps a signed-out visitor on this layout rather than the login screen. */
watch(guest, (current, previous) => previous && !current && go(url('jam.join')))
</script>
