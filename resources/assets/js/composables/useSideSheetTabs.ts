import { useMediaQuery } from '@vueuse/core'
import { computed, ref } from 'vue'
import { t } from '@/i18n'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'
import { requireInjection } from '@/utils/helpers'
import { isSong } from '@/utils/typeGuards'
import { CurrentStreamableKey } from '@/config/symbols'

import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'

/** The tabs about the playing song, which are also the only ones the server saves as the preferred tab. */
const SONG_TABS: SideSheetTab[] = ['Lyrics', 'Artist', 'Album', 'YouTube']

/**
 * The tabs about the playing song, the visualizer and those added by hooks. The side sheet shows them on large screens, and the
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

  const isSongTab = (tab: SideSheetTab | null) => Boolean(tab && SONG_TABS.includes(tab))

  const showsWithoutSong = (tab: SideSheetTab | null) =>
    tab === 'Visualizer' || extraTabs.value.some(({ name }) => name === tab)

  const showsPanes = computed(() => songPlaying.value || showsWithoutSong(activeTab.value))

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
      case 'Visualizer':
        return t('nav.screens.visualizer')
      case 'Queue':
        return t('player.queue.title')
      default:
        return extraTabs.value.find(({ name }) => name === activeTab.value)?.label
    }
  })

  return { activeTab, activeTabLabel, isLargeScreen, songPlaying, extraTabs, isSongTab, showsWithoutSong, showsPanes }
}
