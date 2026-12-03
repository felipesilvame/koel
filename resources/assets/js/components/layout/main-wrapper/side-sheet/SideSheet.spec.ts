import type { Ref } from 'vue'
import { defineComponent, ref } from 'vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { screen, waitFor } from '@testing-library/vue'
import { createHarness } from '@/__tests__/TestHarness'
import { assertOpenModal } from '@/__tests__/assertions'
import { albumStore } from '@/stores/albumStore'
import { artistStore } from '@/stores/artistStore'
import { commonStore } from '@/stores/commonStore'
import { preferenceStore } from '@/stores/preferenceStore'
import { CurrentStreamableKey } from '@/config/symbols'
import { eventBus } from '@/utils/eventBus'
import { Filter } from '@/config/hooks'
import { addFilter, removeFilter } from '@/hooks'
import AboutKoelModal from '@/components/meta/AboutKoelModal.vue'

const openModalMock = vi.fn()

vi.mock('@/composables/useModal', () => ({
  useModal: () => ({
    openModal: openModalMock,
  }),
}))

import Component, { type SideSheetExtraTab } from './SideSheet.vue'

describe('sideSheet.vue', () => {
  const h = createHarness({
    beforeEach: () => {
      openModalMock.mockClear()
      // disable getting and saving the preferences
      h.mock(preferenceStore, 'update')
    },
  })

  const renderComponent = (songRef: Ref<Song | null> = ref(null)) => {
    const artist = h.factory('artist').make()
    const resolveArtistMock = h.mock(artistStore, 'resolve').mockResolvedValue(artist)

    const album = h.factory('album').make()
    const resolveAlbumMock = h.mock(albumStore, 'resolve').mockResolvedValue(album)

    const rendered = h.render(Component, {
      global: {
        stubs: {
          LyricsPane: h.stub('lyrics'),
          AlbumInfo: h.stub('album-info'),
          ArtistInfo: h.stub('artist-info'),
          YouTubeVideoList: h.stub('youtube-video-list'),
          VisualizerScreen: h.stub('visualizer'),
        },
        provide: {
          [<symbol>CurrentStreamableKey]: songRef,
        },
      },
    })

    return {
      rendered,
      resolveArtistMock,
      resolveAlbumMock,
    }
  }

  const openProfileMenu = async () => {
    await h.user.click(screen.getByTestId('profile-dropdown-trigger'))
  }

  it('gets active tab from the preference', async () => {
    preferenceStore.active_extra_panel_tab = 'Lyrics'
    renderComponent(ref(h.factory('song').make()))

    await waitFor(() => {
      expect(screen.getByTestId<HTMLElement>('side-sheet-lyrics').style.display).toBe('')
    })
  })

  it('activates and sets active tab to the preference', async () => {
    preferenceStore.active_extra_panel_tab = 'Lyrics'
    renderComponent(ref(h.factory('song').make()))
    await h.tick()
    await h.user.click(screen.getByTestId('side-sheet-album-tab-header'))

    await waitFor(() => {
      expect(screen.getByTestId<HTMLElement>('side-sheet-lyrics').style.display).toBe('none')
      expect(screen.getByTestId<HTMLElement>('side-sheet-album').style.display).toBe('')
      expect(preferenceStore.active_extra_panel_tab).toBe('Album')
    })
  })

  it('persists collapsed state when closing a tab', async () => {
    preferenceStore.active_extra_panel_tab = 'Lyrics'
    renderComponent(ref(h.factory('song').make()))
    await h.tick()

    // Click the same tab again to collapse
    await h.user.click(screen.getByTestId('side-sheet-lyrics-tab-header'))

    await waitFor(() => {
      expect(preferenceStore.active_extra_panel_tab).toBeNull()
    })
  })

  it('resolves album and fetches album info for the current playable', async () => {
    preferenceStore.active_extra_panel_tab = 'Album'

    const songRef = ref<Song | null>(null)

    const { resolveAlbumMock } = renderComponent(songRef)

    // trigger the side sheet to show album info
    songRef.value = h.factory('song').make()

    await waitFor(() => {
      screen.getByTestId('side-sheet-album')
      screen.getByTestId('album-info')
      expect(resolveAlbumMock).toHaveBeenCalledWith(songRef.value?.album_id)
    })
  })

  it('resolves artist and fetches artist info for the current playable', async () => {
    preferenceStore.active_extra_panel_tab = 'Artist'

    const songRef = ref<Song | null>(null)

    const { resolveArtistMock } = renderComponent(songRef)

    // trigger the side sheet to show artist info
    songRef.value = h.factory('song').make()

    await waitFor(() => {
      screen.getByTestId('side-sheet-artist')
      screen.getByTestId('artist-info')
      expect(resolveArtistMock).toHaveBeenCalledWith(songRef.value?.artist_id)
    })
  })

  it('shows About Koel modal', async () => {
    renderComponent()
    await openProfileMenu()

    await h.user.click(screen.getByTestId('profile-menu-about'))

    await assertOpenModal(openModalMock, AboutKoelModal)
  })

  it('notifies new version', async () => {
    commonStore.state.current_version = 'v1.0.0'
    commonStore.state.latest_version = 'v1.0.1'
    h.actingAsAdmin()
    renderComponent()
    await openProfileMenu()

    screen.getByText('New version available!')
  })

  const hookTab = (overrides: Partial<SideSheetExtraTab> = {}) =>
    addFilter<SideSheetExtraTab[]>(Filter.SIDE_SHEET_TABS, tabs => [
      ...tabs,
      {
        name: 'Jam',
        label: 'Hooked tab',
        icon: defineComponent({ template: '<i />' }),
        panel: defineComponent({ template: '<p data-testid="hooked-panel">Hooked panel</p>' }),
        ...overrides,
      },
    ])

  it('opens a hooked tab like the built-in ones, even with nothing playing', async () => {
    const handle = hookTab()
    renderComponent()

    await h.user.click(screen.getByRole('tab', { name: 'Hooked tab' }))

    screen.getByTestId('hooked-panel')
    removeFilter(handle)
  })

  it('hides a hooked tab that needs a playing song while nothing plays', () => {
    const handle = hookTab({ needsPlayingSong: true })
    renderComponent()

    expect(screen.queryByRole('tab', { name: 'Hooked tab' })).toBeNull()
    removeFilter(handle)
  })

  it('does not save a hooked tab as the preferred one, as the server only knows the built-in tabs', async () => {
    preferenceStore.active_extra_panel_tab = 'Lyrics'
    const handle = hookTab()
    renderComponent()

    await h.user.click(screen.getByRole('tab', { name: 'Hooked tab' }))

    expect(preferenceStore.active_extra_panel_tab).toBe('Lyrics')
    removeFilter(handle)
  })

  it('opens the visualizer with nothing playing, without saving it as the preferred tab', async () => {
    preferenceStore.active_extra_panel_tab = 'Lyrics'
    renderComponent()

    await h.user.click(screen.getByRole('tab', { name: 'Visualizer' }))

    await screen.findByTestId('visualizer')
    expect(preferenceStore.active_extra_panel_tab).toBe('Lyrics')
  })

  it('leaves the tabs to the full player on a small screen', () => {
    h.mock(window, 'matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))

    renderComponent(ref(h.factory('song').make()))

    expect(screen.queryByRole('tab')).toBeNull()
  })

  it('logs out', async () => {
    const emitMock = h.mock(eventBus, 'emit')
    renderComponent()
    await openProfileMenu()

    await h.user.click(screen.getByTestId('profile-menu-logout'))

    expect(emitMock).toHaveBeenCalledWith('LOG_OUT')
  })
})
