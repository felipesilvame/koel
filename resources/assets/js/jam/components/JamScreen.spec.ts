import { screen, waitFor } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeJamRoom, makeJamSession } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'
import Component from './JamScreen.vue'

registerJam()

describe('jamScreen.vue', () => {
  const h = createHarness({
    beforeEach: () => jamStore.reset(),
  })

  it('offers to start or join a Jam', () => {
    h.visit('/jam')
    h.render(Component)

    screen.getByRole('heading', { name: 'Start a Jam' })
    screen.getByRole('heading', { name: 'Join a Jam' })
  })

  it('joins right away from an invite link', async () => {
    const joinMock = h.mock(jamSession, 'join')

    h.visit('/jam/join/abc234')
    h.render(Component)

    await waitFor(() => expect(joinMock).toHaveBeenCalledWith('ABC234'))
  })

  it('joins right away from the link of a static Jam', async () => {
    const joinMock = h.mock(jamSession, 'join')

    h.visit('/jam/s/Synthwave-FM')
    h.render(Component)

    await waitFor(() => expect(joinMock).toHaveBeenCalledWith('synthwave-fm'))
  })

  it("wears a static Jam's branding", () => {
    jamStore.state.session = makeJamSession({
      code: 'synthwave-fm',
      name: 'Midnight Radio',
      static_jam: makeJamRoom({ description: 'Join anytime.', logo: 'https://example.com/logo.webp' }),
    })

    h.visit('/jam/s/synthwave-fm')
    h.render(Component)

    screen.getByText('Join anytime.')
    expect(screen.getByTestId('room-logo').getAttribute('src')).toBe('https://example.com/logo.webp')
  })

  it('does not drop the current Jam for an invite link', async () => {
    jamStore.state.session = makeJamSession({ code: 'ZZZ999' })
    const joinMock = h.mock(jamSession, 'join')

    h.visit('/jam/join/ABC234')
    h.render(Component)
    await h.tick()

    expect(joinMock).not.toHaveBeenCalled()
  })
})
