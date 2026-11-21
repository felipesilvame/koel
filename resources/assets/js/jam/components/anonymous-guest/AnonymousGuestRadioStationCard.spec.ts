import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { playbackService as radioPlayer } from '@/services/RadioPlaybackService'
import { jamSession } from '@/jam/services/jamSession'
import Component from './AnonymousGuestRadioStationCard.vue'

describe('anonymousGuestRadioStationCard.vue', () => {
  const h = createHarness({
    beforeEach: () => h.createAudioPlayer(),
  })

  it('tunes in, which means listening on their own', async () => {
    const station = h.factory('radio-station').make({ playback_state: 'Stopped' })
    const listenAloneMock = h.mock(jamSession, 'listenAlone')
    const playMock = h.mock(radioPlayer, 'play')

    h.render(Component, { props: { station } })
    await h.user.click(screen.getByTestId('radio-station-card-thumbnail'))

    expect(listenAloneMock).toHaveBeenCalled()
    expect(playMock).toHaveBeenCalledWith(station)
  })

  it('turns a playing station off', async () => {
    const station = h.factory('radio-station').make({ playback_state: 'Playing' })
    const stopMock = h.mock(radioPlayer, 'stop')

    h.render(Component, { props: { station } })
    await h.user.click(screen.getByTestId('radio-station-card-thumbnail'))

    expect(stopMock).toHaveBeenCalled()
  })
})
