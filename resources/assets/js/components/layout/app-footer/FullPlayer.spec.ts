import { fireEvent, screen } from '@testing-library/vue'
import { defineComponent, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import type { SideSheetExtraTab } from '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'
import { Filter } from '@/config/hooks'
import { CurrentStreamableKey } from '@/config/symbols'
import { addFilter, removeFilter } from '@/hooks'
import type { BasePlaybackService } from '@/services/BasePlaybackService'
import { playbackManager } from '@/services/playbackManager'
import { queueStore } from '@/stores/queueStore'
import Component from './FullPlayer.vue'

describe('fullPlayer.vue', () => {
  const h = createHarness()

  afterEach(() => {
    vi.useRealTimers()
    playbackManager.currentService = null
  })

  const renderComponent = (
    streamable: Streamable | null = h.factory('song').make(),
    props: { fullscreen?: boolean; nextPlayable?: Playable | null } = {},
  ) =>
    h.render(Component, {
      props: { fullscreen: false, nextPlayable: null, ...props },
      global: {
        stubs: {
          VisualizerScreen: h.stub('visualizer'),
        },
        provide: {
          [<symbol>CurrentStreamableKey]: ref(streamable),
        },
      },
    })

  it('shows the current song', () => {
    renderComponent(h.factory('song').make({ title: 'Talk To You', artist_name: 'ANOTR' }))

    screen.getByText('Now Playing')
    screen.getByRole('heading', { name: 'Talk To You' })
    screen.getByRole('link', { name: 'ANOTR' })
  })

  it('shows the already loaded thumbnail while the large cover loads', () => {
    renderComponent(
      h.factory('song').make({
        album_cover: 'https://example.com/large.jpg',
        album_small_cover: 'https://example.com/small.jpg',
      }),
    )

    const artwork = screen.getByRole<HTMLImageElement>('img', { name: 'Cover image' })

    expect(artwork.src).toBe('https://example.com/large.jpg')
    expect(artwork.style.backgroundImage).toContain('https://example.com/small.jpg')
  })

  it('minimizes from its button', async () => {
    const { emitted } = renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'Minimize player' }))

    expect(emitted().collapse).toHaveLength(1)
  })

  it('minimizes on Escape', async () => {
    const { emitted } = renderComponent()

    screen.getByRole('dialog', { name: 'Now Playing' }).focus()
    await h.user.keyboard('{Escape}')

    expect(emitted().collapse).toHaveLength(1)
  })

  it('asks for the context menu from its button', async () => {
    const { emitted } = renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'More actions' }))

    expect(emitted()['request-menu']).toHaveLength(1)
  })

  it('offers no context menu in fullscreen, where it cannot show', () => {
    renderComponent(h.factory('song').make(), { fullscreen: true })

    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull()
  })

  it('shows the playback position and duration', async () => {
    vi.useFakeTimers()
    const media = { currentTime: 83.4, duration: 296, buffered: { length: 0 }, readyState: 4, src: '' }
    playbackManager.currentService = { media } as unknown as BasePlaybackService

    renderComponent()
    await vi.advanceTimersByTimeAsync(250)

    screen.getByText('01:23')
    screen.getByText('04:56')
  })

  it('has no seek bar for a radio station', () => {
    renderComponent(h.factory('radio-station').make())

    expect(screen.queryByRole('slider', { name: 'Seek' })).toBeNull()
  })

  it('fades its controls out when idle in fullscreen, and back in on a mouse move', async () => {
    vi.useFakeTimers()
    const { rerender } = renderComponent()
    const dialog = screen.getByRole('dialog', { name: 'Now Playing' })

    await rerender({ fullscreen: true, nextPlayable: null })
    await vi.advanceTimersByTimeAsync(5000)

    expect(dialog.classList.contains('hide-controls')).toBe(true)

    await fireEvent.mouseMove(dialog)

    expect(dialog.classList.contains('hide-controls')).toBe(false)
  })

  it('shows a tab in place of the song, until it is tapped again', async () => {
    renderComponent(h.factory('song').make({ title: 'Talk To You' }))
    const lyricsTab = screen.getByRole('tab', { name: 'Lyrics' })

    await h.user.click(lyricsTab)

    screen.getByTestId('side-sheet-lyrics')
    screen.getByText('Lyrics', { selector: 'p' })
    expect(screen.queryByRole('heading', { name: 'Talk To You' })).toBeNull()

    await h.user.click(lyricsTab)

    screen.getByText('Now Playing')
    screen.getByRole('heading', { name: 'Talk To You' })
    expect(screen.queryByTestId('side-sheet-lyrics')).toBeNull()
  })

  it('shows the queue in a tab', async () => {
    queueStore.clearSilently()
    renderComponent(h.factory('radio-station').make())

    await h.user.click(screen.getByRole('tab', { name: 'Queue' }))

    screen.getByText('Queue', { selector: 'p' })
    screen.getByText('No songs queued.')
  })

  it('stays on the queue while nothing is playing', async () => {
    queueStore.clearSilently()
    renderComponent(null)

    await h.user.click(screen.getByRole('tab', { name: 'Queue' }))

    screen.getByText('No songs queued.')
    expect(screen.getAllByRole('tab')).toHaveLength(2)
    expect(screen.queryByRole('slider', { name: 'Seek' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull()
  })

  it('stays on the visualizer while nothing is playing', async () => {
    renderComponent(null)

    await h.user.click(screen.getByRole('tab', { name: 'Visualizer' }))

    await screen.findByTestId('visualizer')
    screen.getByText('Visualizer', { selector: 'p' })
  })

  it('opens a hooked tab while nothing is playing', async () => {
    const handle = addFilter<SideSheetExtraTab[]>(Filter.SIDE_SHEET_TABS, tabs => [
      ...tabs,
      {
        name: 'Jam',
        label: 'Hooked tab',
        icon: defineComponent({ template: '<i />' }),
        panel: defineComponent({ template: '<p>Hooked panel</p>' }),
      },
    ])
    renderComponent(null)

    await h.user.click(screen.getByRole('tab', { name: 'Hooked tab' }))

    screen.getByText('Hooked panel')
    screen.getByText('Hooked tab', { selector: 'p' })
    removeFilter(handle)
  })

  it('shows what plays next while in fullscreen', async () => {
    renderComponent(h.factory('song').make(), {
      fullscreen: true,
      nextPlayable: h.factory('song').make({ title: 'Somebody to Love' }),
    })

    await screen.findByText('Somebody to Love')
  })
})
