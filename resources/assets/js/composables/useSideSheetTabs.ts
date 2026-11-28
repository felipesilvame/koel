import { useMediaQuery } from '@vueuse/core'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'
import { requireInjection } from '@/utils/helpers'
import { isSong } from '@/utils/typeGuards'
import { CurrentStreamableKey } from '@/config/symbols'

import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'

/**
 * The tabs about the playing song and those added by hooks. The side sheet shows them on large screens, and the
 * full player on all of them.
 */
export const useSideSheetTabs = () => {
  const streamable = requireInjection(CurrentStreamableKey, ref(undefined))
  const activeTab = ref<SideSheetTab | null>(null)
  const isLargeScreen = useMediaQuery('(min-width: 768px)')

  const songPlaying = computed(() => Boolean(streamable.value && isSong(streamable.value)))

  const extraTabs = computed(() =>
    applyFilters<SideSheetExtraTab[]>(Filter.SIDE_SHEET_TABS, []).filter(
      ({ needsPlayingSong }) => songPlaying.value || !needsPlayingSong,
    ),
  )

  const isExtraTab = (tab: SideSheetTab | null) => extraTabs.value.some(({ name }) => name === tab)

  /** The built-in panes are about the playing song, so without one only the extra panes can show. */
  const showsPanes = computed(() => songPlaying.value || isExtraTab(activeTab.value))

  const activeTabLabel = computed(() => {
    switch (activeTab.value) {
      case 'Lyrics':
        return t('library.fields.lyrics')
      case 'Artist':
        return t('library.fields.artist')
      case 'Album':
        return t('library.fields.album')
      case 'YouTube':
        return t('nav.screens.youtube')
      case 'Queue':
        return t('player.queue.title')
      default:
        return extraTabs.value.find(({ name }) => name === activeTab.value)?.label
    }
  })

  return { activeTab, activeTabLabel, isLargeScreen, songPlaying, extraTabs, isExtraTab, showsPanes }
}
