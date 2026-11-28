<template>
  <aside class="fixed md:relative top-0 w-screen md:w-auto flex flex-col md:flex-row-reverse z-2">
    <header
      class="controls flex md:flex-col justify-between items-center md:w-[64px] md:py-6 tw:px-0 bg-black/5 md:border-l border-solid md:border-l-k-fg-5 md:border-b-0 md:shadow-none z-2 w-screen flex-row border-b border-b-k-fg-5 border-l-0 shadow-xl py-0 px-6 h-k-header-height"
    >
      <div class="btn-group">
        <SideSheetButton class="md:hidden" @click.prevent="expandSidebar">
          <Icon :icon="faBars" fixed-width />
        </SideSheetButton>
        <SideSheetTabs v-if="isLargeScreen" v-model="activeTab" :extra-tabs :song-playing />
      </div>

      <div class="btn-group">
        <AiButton v-if="usesAi" />
        <ProfileDropdown />
      </div>
    </header>

    <main
      v-if="isLargeScreen && showsPanes"
      v-show="activeTab"
      class="scroll-mask-y panes relative overflow-auto wrap-anywhere"
    >
      <SideSheetPanes :active-tab :extra-tabs expandable-lyrics />
    </main>
  </aside>
</template>

<script lang="ts" setup>
import isMobile from 'ismobilejs'
import { faBars } from '@fortawesome/free-solid-svg-icons'
import { onMounted, toRef, watch } from 'vue'
import type { Component } from 'vue'
import { preferenceStore } from '@/stores/preferenceStore'
import { commonStore } from '@/stores/commonStore'
import { useSideSheetTabs } from '@/composables/useSideSheetTabs'
import { eventBus } from '@/utils/eventBus'

import AiButton from '@/components/layout/main-wrapper/side-sheet/AiButton.vue'
import ProfileDropdown from '@/components/layout/main-wrapper/side-sheet/ProfileDropdown.vue'
import SideSheetButton from '@/components/layout/main-wrapper/side-sheet/SideSheetButton.vue'
import SideSheetPanes from '@/components/layout/main-wrapper/side-sheet/SideSheetPanes.vue'
import SideSheetTabs from '@/components/layout/main-wrapper/side-sheet/SideSheetTabs.vue'

/** A tab added through `Filter.SIDE_SHEET_TABS`, shown after the built-in ones. */
export interface SideSheetExtraTab {
  name: keyof SideSheetExtraTabNames
  label: string
  icon: Component
  panel: Component
  needsPlayingSong?: boolean
}

const usesAi = toRef(commonStore.state, 'uses_ai')

const { activeTab, isLargeScreen, songPlaying, extraTabs, isExtraTab, showsPanes } = useSideSheetTabs()

watch(activeTab, tab => {
  if (!tab) {
    preferenceStore.active_extra_panel_tab = null
    return
  }

  // The server only knows the built-in tabs, and refuses to save any other one.
  if (!isExtraTab(tab)) {
    preferenceStore.active_extra_panel_tab = tab
  }
})

const expandSidebar = () => eventBus.emit('TOGGLE_SIDEBAR')

onMounted(() => {
  if (isMobile.any) {
    return
  }

  activeTab.value = preferenceStore.active_extra_panel_tab
})
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';

.btn-group {
  @apply flex md:flex-col justify-between items-center gap-2;
}

.panes {
  @apply no-hover:overflow-y-auto w-k-side-sheet-width;
}
</style>
