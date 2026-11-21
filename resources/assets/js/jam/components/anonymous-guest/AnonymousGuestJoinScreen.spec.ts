import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import Router from '@/router'
import { authService } from '@/services/authService'
import { registerJam } from '@/jam/registerJam'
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
