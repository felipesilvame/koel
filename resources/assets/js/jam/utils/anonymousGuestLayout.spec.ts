import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import type { Route } from '@/router'
import { authService } from '@/services/authService'
import { makeAnonymousGuest } from '@/jam/__tests__/fixtures'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { ANONYMOUS_GUEST_LAYOUT, resolveAnonymousGuestLayout } from '@/jam/utils/anonymousGuestLayout'

describe('resolveAnonymousGuestLayout', () => {
  createHarness({
    beforeEach: () => {
      authService.destroy()
      anonymousGuestStore.state.guest = null
    },
  })

  const inviteLinkRoute: Route = { name: 'jam.join', path: '/jam/join/:code?', screen: 'Jam' }
  const homeRoute: Route = { name: 'home', path: '/home', screen: 'Home' }

  it('leaves every layout but the login screen alone', () => {
    anonymousGuestStore.state.guest = makeAnonymousGuest()

    expect(resolveAnonymousGuestLayout('default', homeRoute)).toBe('default')
  })

  it('gives a guest their own layout wherever they go', () => {
    anonymousGuestStore.state.guest = makeAnonymousGuest()

    expect(resolveAnonymousGuestLayout('auth', homeRoute)).toBe(ANONYMOUS_GUEST_LAYOUT)
  })

  it('offers to join as a guest from an invite link', () => {
    expect(resolveAnonymousGuestLayout('auth', inviteLinkRoute)).toBe(ANONYMOUS_GUEST_LAYOUT)
    expect(resolveAnonymousGuestLayout('auth', homeRoute)).toBe('auth')
  })

  it('offers to join as a guest from the link of a static Jam', () => {
    expect(resolveAnonymousGuestLayout('auth', { name: 'jam.static', path: '/jam/s/:code', screen: 'Jam' })).toBe(
      ANONYMOUS_GUEST_LAYOUT,
    )
  })

  it('lets someone with a token of their own sign in as usual from an invite link', () => {
    authService.setApiToken('a-users-token')

    expect(resolveAnonymousGuestLayout('auth', inviteLinkRoute)).toBe('auth')
  })
})
