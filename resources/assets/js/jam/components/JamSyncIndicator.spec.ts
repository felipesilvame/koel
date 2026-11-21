import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeJamSession } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'
import Router from '@/router'
import Component from './JamSyncIndicator.vue'

registerJam()

describe('jamSyncIndicator.vue', () => {
  const h = createHarness({
    beforeEach: () => jamStore.reset(),
  })

  const joinAJam = () => {
    jamStore.state.session = makeJamSession()
    jamStore.state.connection = 'connected'
    jamStore.state.roundTripMs = 42
  }

  it('stays hidden outside a Jam', () => {
    h.render(Component)

    expect(screen.queryByTestId('jam-sync-indicator')).toBeNull()
  })

  it('shows the round trip when in sync', () => {
    joinAJam()
    jamStore.state.driftMs = 20

    h.render(Component)

    screen.getByText('Jam · 42 ms')
  })

  it('shows when the player is catching up', () => {
    joinAJam()
    jamStore.state.driftMs = -400

    h.render(Component)

    screen.getByText('Jam · syncing')
  })

  it('says when there is no live connection', () => {
    joinAJam()
    jamStore.state.connection = 'offline'

    h.render(Component)

    screen.getByText('Jam · no live link')
  })

  it('shows a detached guest as not live and syncs them again on click', async () => {
    joinAJam()
    jamStore.state.detached = true
    const goLiveMock = h.mock(jamSession, 'goLive')

    h.render(Component)
    await h.user.click(screen.getByText('Not live · Sync'))

    expect(goLiveMock).toHaveBeenCalled()
  })

  it('starts the sound once the browser blocked it until a tap', async () => {
    joinAJam()
    jamStore.state.needsUserGesture = true
    const resumeMock = h.mock(jamPlayer, 'resumeAfterUserGesture')

    h.render(Component)
    await h.user.click(screen.getByText('Tap to listen'))

    expect(resumeMock).toHaveBeenCalled()
  })

  it('opens the Jam screen', async () => {
    joinAJam()
    const goMock = h.mock(Router, 'go')

    h.render(Component)
    await h.user.click(screen.getByTestId('jam-sync-indicator'))

    expect(goMock).toHaveBeenCalledWith('/#/jam')
  })
})
