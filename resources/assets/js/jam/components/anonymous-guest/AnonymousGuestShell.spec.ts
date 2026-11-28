import { screen } from '@testing-library/vue'
import { ref } from 'vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import { playback, playbackManager } from '@/services/playbackManager'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { makeAnonymousGuest, makeJamSession } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'
import Component from './AnonymousGuestShell.vue'

import '@/components/layout/main-wrapper/side-sheet/SideSheet.vue'
import '@/components/ui/lyrics/LyricsPane.vue'
import '@/components/ui/lyrics/LrcLyricsPane.vue'

registerJam()

describe('anonymousGuestShell.vue', () => {
  const h = createHarness({
    beforeEach: () => {
      anonymousGuestStore.state.guest = makeAnonymousGuest()
      jamStore.reset()
      playbackManager.currentService = null
    },
  })

  const renderComponent = (lyrics: string) => {
    h.mock(anonymousGuestSession, 'start').mockResolvedValue(undefined)
    const song = h.factory('song').make({ lyrics, playback_state: 'Playing' })

    return h.render(Component, {
      global: {
        provide: {
          [<symbol>CurrentStreamableKey]: ref(song),
        },
        stubs: {
          AnonymousGuestMainContent: h.stub('main-content'),
          AnonymousGuestSidebar: h.stub('sidebar'),
        },
      },
    })
  }

  const openLyricsTab = async () => await h.user.click(await screen.findByRole('tab', { name: 'Lyrics' }))

  it('shows a guest the lyrics of the song playing', async () => {
    renderComponent('Talk to me')

    await openLyricsTab()

    expect((await screen.findByTestId('plain-text-lyrics')).textContent).toContain('Talk to me')
  })

  it('does not let a guest seek by tapping a line of synced lyrics', async () => {
    const seekMock = h.mock(localPlayer, 'seekTo')
    renderComponent('[00:12.00]Talk to me')
    await screen.findByRole('tab', { name: 'Lyrics' })
    playback()
    jamStore.state.session = makeJamSession()

    await openLyricsTab()
    await h.user.click(await screen.findByText('Talk to me'))

    expect(seekMock).not.toHaveBeenCalled()
  })
})
