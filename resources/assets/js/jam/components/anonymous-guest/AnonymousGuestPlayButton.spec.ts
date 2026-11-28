import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { ref } from 'vue'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { playbackService as radioPlayer } from '@/services/RadioPlaybackService'
import { jamSession } from '@/jam/services/jamSession'
import Component from './AnonymousGuestPlayButton.vue'

describe('anonymousGuestPlayButton.vue', () => {
  const h = createHarness({
    beforeEach: () => h.createAudioPlayer(),
  })

  const renderComponent = (streamable?: Streamable) =>
    h.render(Component, {
      props: { variant: 'plain' },
      global: {
        provide: {
          [CurrentStreamableKey as symbol]: ref(streamable),
        },
      },
    })

  it('catches up with the Jam when nothing plays', async () => {
    const listenLiveMock = h.mock(jamSession, 'listenLive')

    renderComponent(h.factory('song').make({ playback_state: 'Paused' }))
    await h.user.click(screen.getByRole('button', { name: 'Listen to the Jam live' }))

    expect(listenLiveMock).toHaveBeenCalled()
  })

  it('pauses a playing song', async () => {
    const pauseMock = h.mock(localPlayer, 'pause')

    renderComponent(h.factory('song').make({ playback_state: 'Playing' }))
    await h.user.click(screen.getByRole('button', { name: 'Pause and listen on your own' }))

    expect(pauseMock).toHaveBeenCalled()
  })

  it('turns a playing radio station off', async () => {
    const stopMock = h.mock(radioPlayer, 'stop')

    renderComponent(h.factory('radio-station').make({ playback_state: 'Playing' }))
    await h.user.click(screen.getByRole('button', { name: 'Turn the radio off' }))

    expect(stopMock).toHaveBeenCalled()
  })
})
