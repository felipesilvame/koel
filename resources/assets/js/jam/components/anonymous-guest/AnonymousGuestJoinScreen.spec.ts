import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import Router from '@/router'
import { authService } from '@/services/authService'
import { registerJam } from '@/jam/registerJam'
import { staticJamApi } from '@/jam/services/staticJamApi'
import { jamInviteLink } from '@/jam/utils/inviteLink'
import Component from './AnonymousGuestJoinScreen.vue'

registerJam()

describe('anonymousGuestJoinScreen.vue', () => {
  const h = createHarness({
    beforeEach: () => localStorage.clear(),
  })

  it('fills in the code of the invite link', async () => {
    h.visit('/jam/join/abc234')
    h.render(Component)

    expect((await screen.findByPlaceholderText<HTMLInputElement>('ABC234')).value).toBe('ABC234')
  })

  it('introduces the room of a static Jam before joining it', async () => {
    const fetchMock = h.mock(staticJamApi, 'fetchPreview').mockResolvedValue({
      code: 'synthwave-fm',
      name: 'Midnight Radio',
      description: 'Join anytime.',
      logo: null,
      allow_anonymous_guests: false,
    })

    h.visit('/jam/s/Synthwave-FM')
    h.render(Component)

    await screen.findByRole('heading', { name: 'Midnight Radio' })
    screen.getByText('Join anytime.')
    screen.getByText('Only people with an account can join this room.')
    expect(fetchMock).toHaveBeenCalledWith('synthwave-fm')
  })

  it('shows the logo of the static Jam before joining it', async () => {
    h.mock(staticJamApi, 'fetchPreview').mockResolvedValue({
      code: 'synthwave-fm',
      name: 'Midnight Radio',
      description: 'Join anytime.',
      logo: 'https://cdn.test/midnight-radio.png',
      allow_anonymous_guests: true,
    })

    h.visit('/jam/s/Synthwave-FM')
    h.render(Component)

    await screen.findByRole('heading', { name: 'Midnight Radio' })
    expect(screen.getByRole('img', { name: 'Logo' }).getAttribute('src')).toBe('https://cdn.test/midnight-radio.png')
  })

  it('comes back to the invite link after logging in instead', async () => {
    const redirectMock = h.mock(authService, 'setRedirect')
    const goMock = h.mock(Router, 'go')

    h.visit('/jam/join/abc234')
    h.render(Component)
    await h.user.click(screen.getByRole('button', { name: 'Have an account? Log in' }))

    expect(redirectMock).toHaveBeenCalledWith(jamInviteLink('ABC234'))
    expect(goMock).toHaveBeenCalledWith('/')
  })
})
