import { screen } from '@testing-library/vue'
import { ref } from 'vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import { playbackService } from '@/services/QueuePlaybackService'
import { volumeManager } from '@/services/volumeManager'
import { preferenceStore } from '@/stores/preferenceStore'
import Component from './MiniPlayer.vue'

describe('miniPlayer.vue', () => {
  const h = createHarness()

  const renderComponent = (streamable: Streamable) =>
    h.render(Component, {
      global: {
        provide: {
          [<symbol>CurrentStreamableKey]: ref(streamable),
        },
      },
    })

  it('opens the player from a click on the bar', async () => {
    const { emitted } = renderComponent(h.factory('song').make({ title: 'Talk To You' }))

    await h.user.click(screen.getByText('Talk To You'))

    expect(emitted().expand).toHaveLength(1)
  })

  it('leaves the player closed when a link on the bar is followed', async () => {
    const { emitted } = renderComponent(h.factory('song').make({ artist_name: 'ANOTR' }))

    await h.user.click(screen.getByRole('link', { name: 'ANOTR' }))

    expect(emitted().expand).toBeUndefined()
  })

  it('plays the next playable', async () => {
    h.createAudioPlayer()
    const playNextMock = h.mock(playbackService, 'playNext')

    renderComponent(h.factory('song').make())

    await h.user.click(screen.getByRole('button', { name: 'Play next in queue' }))

    expect(playNextMock).toHaveBeenCalled()
  })

  it('sets the player to the saved volume', () => {
    preferenceStore.volume = 4

    renderComponent(h.factory('song').make())

    expect(volumeManager.get()).toBe(4)
  })

  it('leaves the player closed while the volume is adjusted', async () => {
    const { emitted } = renderComponent(h.factory('song').make())

    await h.user.click(screen.getByRole('slider', { name: 'Volume' }))

    expect(emitted().expand).toBeUndefined()
  })

  it('has nothing to skip to on a radio station', () => {
    renderComponent(h.factory('radio-station').make())

    expect(screen.getByRole('button', { name: 'Play next in queue' }).hasAttribute('disabled')).toBe(true)
  })
})
