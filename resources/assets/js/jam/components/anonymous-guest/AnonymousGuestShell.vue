<template>
  <main
    class="fixed inset-0 overflow-hidden md:relative md:inset-auto md:h-screen md:overflow-visible pt-k-header-height md:pt-0 flex flex-col justify-end"
    data-testid="anonymous-guest-shell"
  >
    <div class="relative flex flex-1 overflow-hidden">
      <AnonymousGuestSidebar v-if="started" />

      <div class="flex flex-1 flex-col justify-end min-w-0 min-h-0">
        <AnonymousGuestMainContent v-if="started" class="m-4 md:ml-0 mb-0 bg-k-fg-3 border border-k-fg-5 rounded-xl" />
        <AnonymousGuestFooter />
      </div>

      <template v-if="started">
        <SideSheet />
        <ModalWrapper />
      </template>
    </div>

    <LyricsOverlay v-if="started" />
  </main>
</template>

<script lang="ts" setup>
import { onMounted, ref } from 'vue'
import { t } from '@/i18n'
import { defineAsyncComponent } from '@/utils/helpers'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useMessageToaster } from '@/composables/useMessageToaster'
import { useOverlay } from '@/composables/useOverlay'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import { jamNotifier } from '@/jam/services/jamNotifier'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'

import AnonymousGuestFooter from '@/jam/components/anonymous-guest/AnonymousGuestFooter.vue'

const AnonymousGuestMainContent = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestMainContent.vue'),
)
const AnonymousGuestSidebar = defineAsyncComponent(
  () => import('@/jam/components/anonymous-guest/AnonymousGuestSidebar.vue'),
)
const LyricsOverlay = defineAsyncComponent(() => import('@/components/ui/lyrics/LyricsOverlay.vue'))
const ModalWrapper = defineAsyncComponent(() => import('@/components/layout/ModalWrapper.vue'))
const SideSheet = defineAsyncComponent(() => import('@/components/layout/main-wrapper/side-sheet/SideSheet.vue'))

const { toastInfo } = useMessageToaster()
const { showOverlay, hideOverlay } = useOverlay()
const { handleHttpError } = useErrorHandler('dialog')

const started = ref(false)

jamNotifier.use(toastInfo)

/**
 * The footer is there from the start, because following the Jam needs its audio element.
 */
onMounted(async () => {
  showOverlay({ message: t('features.jam.guest.tuning_in') })

  try {
    await anonymousGuestSession.start()
    started.value = true
  } catch (error: unknown) {
    handleHttpError(error)
    anonymousGuestStore.signOut()
  } finally {
    hideOverlay()
  }
})
</script>
