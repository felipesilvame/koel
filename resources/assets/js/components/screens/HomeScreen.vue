<template>
  <ScreenBase id="homeWrapper">
    <template #header>
      <ScreenHeader layout="collapsed">
        {{ greeting }}
        <template #controls>
          <button
            v-if="!libraryEmpty"
            v-koel-tooltip
            type="button"
            class="w-9 h-9 rounded-full flex items-center justify-center text-k-fg-70 hover:text-k-fg hover:bg-k-fg-5 transition shrink-0"
            data-testid="reorder-home-blocks-btn"
            @click="openReorderModal"
          >
            <ListChevronsUpDownIcon class="w-5 h-5" />
            <span class="sr-only">{{ t('library.home.reorder') }}</span>
          </button>
        </template>
      </ScreenHeader>
    </template>

    <ScreenEmptyState v-if="libraryEmpty">
      <template #icon>
        <Icon :icon="faVolumeOff" />
      </template>
      {{ t('library.home.no_songs') }}
      <EmptyLibraryHint />
    </ScreenEmptyState>

    <div v-else class="home-sections space-y-12 w-full">
      <component
        v-for="block in orderedBlocks"
        :key="block.id"
        :is="block.component"
        v-bind="block.props"
        :loading
        :data-testid="block.id"
      />
      <BtnScrollToTop />
    </div>
  </ScreenBase>
</template>

<script lang="ts" setup>
import { faVolumeOff } from '@fortawesome/free-solid-svg-icons'
import { ListChevronsUpDownIcon } from 'lucide-vue-next'
import { sample } from 'lodash-es'
import type { Component } from 'vue'
import { computed, defineAsyncComponent, ref } from 'vue'
import { t } from '@/i18n'
import type { MessageKey } from '@/i18n/types'
import { eventBus } from '@/utils/eventBus'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'
import { commonStore } from '@/stores/commonStore'
import { overviewStore } from '@/stores/overviewStore'
import { preferenceStore } from '@/stores/preferenceStore'
import { userStore } from '@/stores/userStore'
import { useRouter } from '@/composables/useRouter'
import { useModal } from '@/composables/useModal'
import { useErrorHandler } from '@/composables/useErrorHandler'

import RecentlyPlayedPlayables from '@/components/screens/home/RecentlyPlayedPlayables.vue'
import AlbumArtistShelf from '@/components/screens/home/AlbumArtistShelf.vue'
import PlayableShelf from '@/components/screens/home/PlayableShelf.vue'
import SimilarSongs from '@/components/screens/home/SimilarSongs.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import ScreenEmptyState from '@/components/ui/ScreenEmptyState.vue'
import BtnScrollToTop from '@/components/ui/BtnScrollToTop.vue'
import ScreenBase from '@/components/screens/ScreenBase.vue'
import EmptyLibraryHint from '@/components/ui/EmptyLibraryHint.vue'

const ReorderBlocksModal = defineAsyncComponent(() => import('@/components/screens/home/ReorderBlocksModal.vue'))

export interface HomeBlock {
  id: string
  label: string
  component: Component
  props?: Record<string, unknown>
}

const blocks = computed(() =>
  applyFilters<HomeBlock[]>(Filter.HOME_BLOCKS, [
    {
      id: 'recently-played-songs',
      label: t('library.home.blocks.recently_played'),
      component: RecentlyPlayedPlayables,
    },
    {
      id: 'recently-added-albums',
      label: t('library.home.blocks.latest_albums'),
      component: AlbumArtistShelf,
      props: {
        header: t('library.home.blocks.latest_albums'),
        stateKey: 'recentlyAddedAlbums',
        emptyText: t('library.home.blocks.latest_albums_empty'),
      },
    },
    { id: 'similar-songs', label: t('library.home.blocks.similar_songs'), component: SimilarSongs },
    {
      id: 'most-played-albums',
      label: t('library.home.blocks.top_albums'),
      component: AlbumArtistShelf,
      props: {
        header: t('library.home.blocks.top_albums'),
        stateKey: 'mostPlayedAlbums',
        emptyText: t('library.albums.none'),
      },
    },
    {
      id: 'most-played-songs',
      label: t('library.home.blocks.most_played'),
      component: PlayableShelf,
      props: {
        header: t('library.home.blocks.most_played'),
        stateKey: 'mostPlayedSongs',
        emptyText: t('library.home.blocks.most_played_empty'),
      },
    },
    {
      id: 'most-played-artists',
      label: t('library.home.blocks.top_artists'),
      component: AlbumArtistShelf,
      props: {
        header: t('library.home.blocks.top_artists'),
        stateKey: 'mostPlayedArtists',
        emptyText: t('library.artists.none'),
      },
    },
    {
      id: 'recently-added-songs',
      label: t('library.home.blocks.new_songs'),
      component: PlayableShelf,
      props: {
        header: t('library.home.blocks.new_songs'),
        stateKey: 'recentlyAddedSongs',
        emptyText: t('playlists.no_songs'),
      },
    },
    {
      id: 'recently-added-artists',
      label: t('library.home.blocks.new_artists'),
      component: AlbumArtistShelf,
      props: {
        header: t('library.home.blocks.new_artists'),
        stateKey: 'recentlyAddedArtists',
        emptyText: t('library.home.blocks.new_artists_empty'),
      },
    },
    {
      id: 'least-played-songs',
      label: t('library.home.blocks.hidden_gems'),
      component: PlayableShelf,
      props: {
        header: t('library.home.blocks.hidden_gems'),
        stateKey: 'leastPlayedSongs',
        emptyText: t('library.home.blocks.hidden_gems_empty'),
      },
    },
    {
      id: 'random-songs',
      label: t('library.home.blocks.random_songs'),
      component: PlayableShelf,
      props: {
        header: t('library.home.blocks.random_songs'),
        stateKey: 'randomSongs',
        emptyText: t('playlists.no_songs'),
        refresh: () => overviewStore.refreshRandomSongs(),
      },
    },
    {
      id: 'random-albums',
      label: t('library.home.blocks.random_albums'),
      component: AlbumArtistShelf,
      props: {
        header: t('library.home.blocks.random_albums'),
        stateKey: 'randomAlbums',
        emptyText: t('library.home.blocks.no_albums_yet'),
        refresh: () => overviewStore.refreshRandomAlbums(),
      },
    },
    {
      id: 'random-artists',
      label: t('library.home.blocks.random_artists'),
      component: AlbumArtistShelf,
      props: {
        header: t('library.home.blocks.random_artists'),
        stateKey: 'randomArtists',
        emptyText: t('library.home.blocks.no_artists_yet'),
        refresh: () => overviewStore.refreshRandomArtists(),
      },
    },
  ]),
)

const { openModal } = useModal()

const greetings: MessageKey[] = [
  'library.home.greetings.oh_hai',
  'library.home.greetings.hey',
  'library.home.greetings.howdy',
  'library.home.greetings.yo',
  'library.home.greetings.hows_it_going',
  'library.home.greetings.sup',
  'library.home.greetings.hows_life',
  'library.home.greetings.hows_your_day',
  'library.home.greetings.how_have_you_been',
]

const greeting = computed(() => (userStore.current ? t(sample(greetings)!, { name: userStore.current.name }) : ''))
const libraryEmpty = computed(() => commonStore.state.song_length === 0)

const loading = ref(false)
let initialized = false
let overviewOutdated = false

const orderBlocks = (blocksToOrder: HomeBlock[], savedOrder: string[]) => {
  const ordered = savedOrder
    .map(id => blocksToOrder.find(block => block.id === id))
    .filter((block): block is HomeBlock => Boolean(block))

  blocksToOrder.forEach((block, index) => {
    if (ordered.includes(block)) {
      return
    }

    const predecessor = blocksToOrder[index - 1]
    ordered.splice(predecessor ? ordered.indexOf(predecessor) + 1 : 0, 0, block)
  })

  return ordered
}

const orderedBlocks = computed(() => orderBlocks(blocks.value, preferenceStore.home_blocks_order ?? []))

const openReorderModal = () =>
  openModal<'REORDER_HOME_BLOCKS'>(ReorderBlocksModal, {
    blocks: orderedBlocks.value.map(({ id, label }) => ({ id, label })),
  })

eventBus
  .on('SONGS_DELETED', () => overviewStore.fetch())
  .on('SONGS_UPDATED', () => overviewStore.fetch())
  .on('ALBUM_MERGED', () => overviewStore.fetch())
  .on('ARTIST_MERGED', () => overviewStore.fetch())
  .on('SONG_UPLOADED', () => {
    overviewOutdated = true
  })

useRouter().onScreenActivated('Home', async () => {
  if (!initialized) {
    overviewOutdated = false
    loading.value = true
    try {
      await overviewStore.fetch()
      initialized = true
    } catch (error: unknown) {
      useErrorHandler('dialog').handleHttpError(error)
    } finally {
      loading.value = false
    }
  } else if (overviewOutdated) {
    overviewOutdated = false
    await overviewStore.fetch()
  }
})
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';
.home-sections {
  @apply min-w-0;

  > * {
    @apply min-w-0;
  }

  > *:not(:first-child) {
    @apply relative;

    /* Divider sits in the gap between blocks. */
    &::before {
      @apply content-[''] absolute -top-6 left-0 right-0 -mx-6 h-px bg-k-fg-5;
    }
  }
}
</style>
