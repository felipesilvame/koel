import { screen } from '@testing-library/vue'
import { ref } from 'vue'
import { afterEach, describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import { playbackService } from '@/services/QueuePlaybackService'
import { playbackSpeedService } from '@/services/playbackSpeedService'
import { volumeManager } from '@/services/volumeManager'
import { preferenceStore } from '@/stores/preferenceStore'
import Component from './MiniPlayer.vue'

describe('miniPlayer.vue', () => {
  const h = createHarness()

  const renderComponent = (streamable: Streamable, listenOnly = false) =>
    h.render(Component, {
      props: { listenOnly },
      global: {
        provide: {
          [<symbol>CurrentStreamableKey]: ref(streamable),
        },
      },
    })

  const supportMiniPlayerWindows = () => h.setReadOnlyProperty(window, 'documentPictureInPicture', {})

  afterEach(() => Reflect.deleteProperty(window, 'documentPictureInPicture'))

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

  it('offers playback speeds and a mini player window for a song', () => {
    supportMiniPlayerWindows()

    renderComponent(h.factory('song').make())

    expect(screen.getByRole('button', { name: /Playback speed/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Open mini player' })).toBeTruthy()
  })

  it('hides the playback speed while it is locked', () => {
    h.mock(playbackSpeedService, 'isLocked').mockReturnValue(true)

    renderComponent(h.factory('song').make())

    expect(screen.queryByRole('button', { name: /Playback speed/ })).toBeNull()
  })

  it('gives listen-only guests neither playback speeds nor a mini player window', () => {
    supportMiniPlayerWindows()

    renderComponent(h.factory('song').make(), true)

    expect(screen.queryByRole('button', { name: /Playback speed/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Open mini player' })).toBeNull()
  })

  it('leaves the player closed while a playback speed is picked', async () => {
    const { emitted } = renderComponent(h.factory('song').make())

    await h.user.click(screen.getByRole('button', { name: /Playback speed/ }))
    await h.user.click(screen.getByRole('button', { name: '1.5×' }))

    expect(emitted().expand).toBeUndefined()
  })

  it('has nothing to skip to on a radio station', () => {
    renderComponent(h.factory('radio-station').make())

    expect(screen.getByRole('button', { name: 'Play next in queue' }).hasAttribute('disabled')).toBe(true)
  })
})
