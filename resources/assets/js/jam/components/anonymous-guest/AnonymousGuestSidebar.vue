<template>
  <nav
    :class="{ showing: mobileShowing }"
    aria-label="Jam"
    class="flex flex-col fixed md:relative left-0 top-0 h-full w-full md:w-k-sidebar-width z-999 md:z-10"
  >
    <section class="flex md:hidden items-center border-b border-b-k-fg-5 h-k-header-height px-6">
      <div class="bg-k-fg-5 rounded-full">
        <SideSheetButton @click.prevent="mobileShowing = false">
          <Icon :icon="faTimes" fixed-width />
          <span class="sr-only">{{ t('features.jam.guest.close_menu') }}</span>
        </SideSheetButton>
      </div>
    </section>

    <section class="p-6 flex items-center gap-3">
      <img :alt="brandName" :src="roomLogo ?? logo" class="size-8 object-contain" />
      <span class="text-k-fg-70 overflow-hidden text-ellipsis whitespace-nowrap">{{ sessionName }}</span>
    </section>

    <SidebarSection class="pt-2">
      <template #header>
        <SidebarSectionHeader>{{ t('features.jam.guest.listening') }}</SidebarSectionHeader>
      </template>

      <ul>
        <SidebarItem :active="screen === 'Jam'" :href="url('jam')">
          <template #icon>
            <UsersIcon :size="16" />
          </template>
          Jam
        </SidebarItem>
        <SidebarItem :active="screen === 'Queue'" :href="url('queue')">
          <template #icon>
            <Icon :icon="faListOl" fixed-width />
          </template>
          {{ t('nav.screens.queue') }}
        </SidebarItem>
        <SidebarItem v-if="usesRadio" :active="screen === 'Radio.Stations'" :href="url('radio-stations.index')">
          <template #icon>
            <RadioIcon :size="16" />
          </template>
          {{ t('features.jam.guest.radio') }}
        </SidebarItem>
        <SidebarItem :active="screen === 'Visualizer'" :href="url('visualizer')">
          <template #icon>
            <Icon :icon="faBolt" fixed-width />
          </template>
          {{ t('nav.screens.visualizer') }}
        </SidebarItem>
        <SidebarItem :active="screen === 'Settings'" :href="url('settings')">
          <template #icon>
            <SlidersHorizontalIcon :size="16" />
          </template>
          {{ t('features.jam.guest.preferences') }}
        </SidebarItem>
      </ul>
    </SidebarSection>

    <section class="p-6 flex-1 flex flex-col justify-end">
      <Btn size="small" variant="neutral" @click.prevent="leave">{{ t('features.jam.leave.leave') }}</Btn>
    </section>
  </nav>
</template>

<script lang="ts" setup>
import { faBolt, faListOl, faTimes } from '@fortawesome/free-solid-svg-icons'
import { RadioIcon, SlidersHorizontalIcon, UsersIcon } from 'lucide-vue-next'
import { computed, onBeforeUnmount, ref } from 'vue'
import { t } from '@/i18n'
import { eventBus } from '@/utils/eventBus'
import { commonStore } from '@/stores/commonStore'
import { useBranding } from '@/composables/useBranding'
import { useDialogBox } from '@/composables/useDialogBox'
import { useErrorHandler } from '@/composables/useErrorHandler'
import { useRouter } from '@/composables/useRouter'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import { jamStore } from '@/jam/stores/jamStore'
import { toAnonymousGuestScreen } from '@/jam/utils/anonymousGuestScreens'

import Btn from '@/components/ui/form/Btn.vue'
import SideSheetButton from '@/components/layout/main-wrapper/side-sheet/SideSheetButton.vue'
import SidebarItem from '@/components/layout/main-wrapper/sidebar/SidebarItem.vue'
import SidebarSection from '@/components/layout/main-wrapper/sidebar/SidebarSection.vue'
import SidebarSectionHeader from '@/components/layout/main-wrapper/sidebar/SidebarSectionHeader.vue'

const { getCurrentScreen, onRouteChanged, url } = useRouter()
const { logo, name: brandName } = useBranding()
const { showConfirmDialog } = useDialogBox()
const { handleHttpError } = useErrorHandler('dialog')

const mobileShowing = ref(false)

const usesRadio = computed(() => commonStore.state.uses_radio)
const screen = computed(() => toAnonymousGuestScreen(getCurrentScreen(), usesRadio.value))
const sessionName = computed(() => jamStore.state.session?.name ?? 'Jam')
const roomLogo = computed(() => jamStore.state.session?.static_jam?.logo)

const leave = async () => {
  if (!(await showConfirmDialog(t('features.jam.leave.confirm')))) {
    return
  }

  try {
    await anonymousGuestSession.leave()
  } catch (error: unknown) {
    handleHttpError(error)
  }
}

const toggleOnMobile = () => (mobileShowing.value = !mobileShowing.value)

onRouteChanged(() => (mobileShowing.value = false))

eventBus.on('TOGGLE_SIDEBAR', toggleOnMobile)

onBeforeUnmount(() => eventBus.off('TOGGLE_SIDEBAR', toggleOnMobile))
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

nav {
  @media screen and (max-width: 768px) {
    background-color: var(--color-bg);
    background-image: var(--bg-image);
    background-attachment: var(--bg-attachment);
    background-size: var(--bg-size);
    background-position: var(--bg-position);

    transform: translateX(-100vw);
    transition: transform 0.2s ease-in-out;

    &.showing {
      transform: translateX(0);
    }
  }
}
</style>
