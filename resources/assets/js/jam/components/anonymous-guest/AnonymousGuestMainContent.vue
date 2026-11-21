<template>
  <section id="mainContent" class="flex-1 relative overflow-hidden" tabindex="-1">
    <VisualizerScreen v-if="screen === 'Visualizer'" />
    <AnonymousGuestQueueScreen v-else-if="screen === 'Queue'" />
    <AnonymousGuestRadioScreen v-else-if="screen === 'Radio.Stations'" />
    <AnonymousGuestPreferencesScreen v-else-if="screen === 'Settings'" />
    <AnonymousGuestJamScreen v-else />
  </section>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { defineAsyncComponent } from '@/utils/helpers'
import { commonStore } from '@/stores/commonStore'
import { useRouter } from '@/composables/useRouter'
import { toAnonymousGuestScreen } from '@/jam/utils/anonymousGuestScreens'

const AnonymousGuestJamScreen = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestJamScreen.vue'),
)
const AnonymousGuestPreferencesScreen = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestPreferencesScreen.vue'),
)
const AnonymousGuestQueueScreen = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestQueueScreen.vue'),
)
const AnonymousGuestRadioScreen = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestRadioScreen.vue'),
)
const VisualizerScreen = defineAsyncComponent(() => import('@/components/screens/VisualizerScreen.vue'))

const { getCurrentScreen } = useRouter()

const screen = computed(() => toAnonymousGuestScreen(getCurrentScreen(), commonStore.state.uses_radio))
</script>
