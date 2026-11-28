import { screen, within } from '@testing-library/vue'
import { reactive, ref } from 'vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import { queueStore } from '@/stores/queueStore'
import Component from './AnonymousGuestFooter.vue'

describe('anonymousGuestFooter.vue', () => {
  const h = createHarness()

  const renderComponent = () => {
    const song = h.factory('song').make({
      title: 'Talk To You',
      artist_name: 'ANOTR',
      playback_state: 'Paused',
    })

    return h.render(Component, {
      global: {
        provide: {
          [<symbol>CurrentStreamableKey]: ref(song),
        },
      },
    })
  }

  it('gives the guest nothing but listening on the bar', () => {
    const { container } = renderComponent()

    screen.getByText('ANOTR')
    screen.getByRole('button', { name: 'Listen to the Jam live' })
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Play next in queue' })).toBeNull()
    expect(container.querySelector('[draggable="true"]')).toBeNull()
  })

  it('opens a full player that only listens', async () => {
    renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'Open player' }))
    const player = within(screen.getByRole('dialog', { name: 'Now Playing' }))

    player.getByRole('heading', { name: 'Talk To You' })
    player.getByRole('button', { name: 'Listen to the Jam live' })
    expect(player.queryByRole('link')).toBeNull()
    expect(player.queryByRole('button', { name: 'Play next in queue' })).toBeNull()
    expect(player.queryByRole('button', { name: 'More actions' })).toBeNull()
  })

  it("shows the Jam's queue in a tab on a small screen", async () => {
    h.mock(window, 'matchMedia', (query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    queueStore.state.playables = reactive(h.factory('song').make(2))
    renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'Open player' }))
    await h.user.click(screen.getByRole('tab', { name: 'Queue' }))

    expect(within(screen.getByTestId('anonymous-guest-queue')).getAllByRole('listitem')).toHaveLength(2)
  })
})
