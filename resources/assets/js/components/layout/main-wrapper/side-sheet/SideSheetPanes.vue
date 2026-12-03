<template>
  <SideSheetPanelLazyWrapper
    id="extraPanelLyrics"
    :active="activeTab === 'Lyrics'"
    :should-mount="shouldMountTab('Lyrics')"
    aria-labelledby="extraTabLyrics"
    data-testid="side-sheet-lyrics"
  >
    <LyricsPane v-if="streamable" :song="streamable" :expandable="expandableLyrics" />
  </SideSheetPanelLazyWrapper>

  <SideSheetPanelLazyWrapper
    id="extraPanelArtist"
    :active="activeTab === 'Artist'"
    :should-mount="shouldMountTab('Artist')"
    data-testid="side-sheet-artist"
    aria-labelledby="extraTabArtist"
  >
    <ArtistInfo v-if="artist && !loadingArtist" :artist class="px-6 py-8" mode="aside" />
    <SideSheetArtistAlbumInfoSkeleton
      v-else
      class="px-6 py-8"
      role="status"
      aria-busy="true"
      :aria-label="t('common.loading')"
    />
  </SideSheetPanelLazyWrapper>

  <SideSheetPanelLazyWrapper
    id="extraPanelAlbum"
    :active="activeTab === 'Album'"
    :should-mount="shouldMountTab('Album')"
    data-testid="side-sheet-album"
    aria-labelledby="extraTabAlbum"
  >
    <AlbumInfo v-if="album && !loadingAlbum" :album class="px-6 py-8" mode="aside" />
    <SideSheetArtistAlbumInfoSkeleton
      v-else
      class="px-6 py-8"
      role="status"
      aria-busy="true"
      :aria-label="t('common.loading')"
    />
  </SideSheetPanelLazyWrapper>

  <SideSheetPanelLazyWrapper
    id="extraPanelYouTube"
    :active="activeTab === 'YouTube'"
    :should-mount="shouldMountTab('YouTube')"
    aria-labelledby="extraTabYouTube"
    data-testid="side-sheet-youtube"
  >
    <YouTubeVideoList v-if="shouldShowYouTubeTab && streamable" :song="streamable" class="px-6 py-8" />
  </SideSheetPanelLazyWrapper>

  <SideSheetPanelLazyWrapper
    id="extraPanelVisualizer"
    :active="activeTab === 'Visualizer'"
    :should-mount="activeTab === 'Visualizer'"
    aria-labelledby="extraTabVisualizer"
    data-testid="side-sheet-visualizer"
  >
    <VisualizerScreen class="relative h-full" />
  </SideSheetPanelLazyWrapper>

  <SideSheetPanelLazyWrapper
    v-for="tab in extraTabs"
    :id="`extraPanel${tab.name}`"
    :key="tab.name"
    :active="activeTab === tab.name"
    :aria-labelledby="`extraTab${tab.name}`"
    :data-testid="`side-sheet-${tab.name.toLowerCase()}`"
    :should-mount="shouldMountTab(tab.name)"
  >
    <component :is="tab.panel" />
  </SideSheetPanelLazyWrapper>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import { t } from '@/i18n'
import { albumStore } from '@/stores/albumStore'
import { artistStore } from '@/stores/artistStore'
import { useThirdPartyServices } from '@/composables/useThirdPartyServices'
import { isSong } from '@/utils/typeGuards'
import { defineAsyncComponent, requireInjection } from '@/utils/helpers'
import { CurrentStreamableKey } from '@/config/symbols'

import SideSheetPanelLazyWrapper from '@/components/layout/main-wrapper/side-sheet/SideSheetPanelLazyWrapper.vue'
import SideSheetArtistAlbumInfoSkeleton from '@/components/layout/main-wrapper/side-sheet/SideSheetArtistAlbumInfoSkeleton.vue'

import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'

const LyricsPane = defineAsyncComponent(() => import('@/components/ui/lyrics/LyricsPane.vue'))
const ArtistInfo = defineAsyncComponent(() => import('@/components/artist/ArtistInfo.vue'))
const AlbumInfo = defineAsyncComponent(() => import('@/components/album/AlbumInfo.vue'))
const YouTubeVideoList = defineAsyncComponent(() => import('@/components/ui/youtube/YouTubeVideoList.vue'))
const VisualizerScreen = defineAsyncComponent(() => import('@/components/screens/VisualizerScreen.vue'))

const props = defineProps<{
  activeTab: SideSheetTab | null
  extraTabs: SideSheetExtraTab[]
  expandableLyrics?: boolean
}>()

const { useYouTube } = useThirdPartyServices()

const streamable = requireInjection(CurrentStreamableKey, ref(undefined))
const activatedTabs = ref<SideSheetTab[]>([])

const artist = ref<Artist>()
const album = ref<Album>()
const loadingArtist = ref(false)
const loadingAlbum = ref(false)

const shouldShowYouTubeTab = computed(() => useYouTube.value && streamable.value && isSong(streamable.value))

const shouldMountTab = (tab: SideSheetTab) => activatedTabs.value.includes(tab)

const maybeResolveArtist = async (song: Song) => {
  if (song.artist_id === artist.value?.id) {
    return
  }

  loadingArtist.value = true
  artist.value = await artistStore.resolve(song.artist_id)
  loadingArtist.value = false
}

const maybeResolveAlbum = async (song: Song) => {
  if (song.album_id === album.value?.id) {
    return
  }

  loadingAlbum.value = true
  album.value = await albumStore.resolve(song.album_id)
  loadingAlbum.value = false
}

const resolveArtistOrAlbum = (tab: SideSheetTab, song: Song) => {
  switch (tab) {
    case 'Artist':
      return maybeResolveArtist(song)
    case 'Album':
      return maybeResolveAlbum(song)
    default:
      break
  }
}

watch(
  [() => props.activeTab, streamable],
  ([tab, current]) => {
    if (!tab) {
      return
    }

    if (!shouldMountTab(tab)) {
      activatedTabs.value.push(tab)
    }

    if (current && isSong(current)) {
      resolveArtistOrAlbum(tab, current)
    }
  },
  { immediate: true },
)
</script>
