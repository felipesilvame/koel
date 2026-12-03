<template>
  <SideSheetTabHeader v-if="songPlaying" v-model="activeTab" :tooltip-placement />
  <SideSheetButton
    v-for="tab in extraTabs"
    :id="`extraTab${tab.name}`"
    :key="tab.name"
    v-koel-tooltip:[tooltipPlacement]
    :class="{ active: activeTab === tab.name }"
    :data-testid="`side-sheet-${tab.name.toLowerCase()}-tab-header`"
    role="tab"
    @click.prevent="toggleTab(tab.name)"
  >
    <component :is="tab.icon" />
    <span class="sr-only">{{ tab.label }}</span>
  </SideSheetButton>
  <SideSheetButton
    id="extraTabVisualizer"
    v-koel-tooltip:[tooltipPlacement]
    :class="{ active: activeTab === 'Visualizer' }"
    data-testid="side-sheet-visualizer-tab-header"
    role="tab"
    @click.prevent="toggleTab('Visualizer')"
  >
    <Icon :icon="faBolt" fixed-width />
    <span class="sr-only">{{ t('nav.screens.visualizer') }}</span>
  </SideSheetButton>
  <SideSheetButton
    v-if="showsQueue"
    id="extraTabQueue"
    v-koel-tooltip:[tooltipPlacement]
    :class="{ active: activeTab === 'Queue' }"
    data-testid="side-sheet-queue-tab-header"
    role="tab"
    @click.prevent="toggleTab('Queue')"
  >
    <Icon :icon="faListOl" fixed-width />
    <span class="sr-only">{{ t('player.queue.title') }}</span>
  </SideSheetButton>
</template>

<script lang="ts" setup>
import { faBolt, faListOl } from '@fortawesome/free-solid-svg-icons'
import { t } from '@/i18n'

import SideSheetButton from '@/components/layout/main-wrapper/side-sheet/SideSheetButton.vue'
import SideSheetTabHeader from '@/components/layout/main-wrapper/side-sheet/SideSheetTabHeader.vue'

import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'

withDefaults(
  defineProps<{
    songPlaying: boolean
    extraTabs: SideSheetExtraTab[]
    showsQueue?: boolean
    tooltipPlacement?: 'left' | 'bottom'
  }>(),
  { tooltipPlacement: 'left' },
)

const activeTab = defineModel<SideSheetTab | null>({ required: true })

const toggleTab = (tab: SideSheetTab) => (activeTab.value = activeTab.value === tab ? null : tab)
</script>
