import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { authService } from '@/services/authService'
import { defaultPreferences } from '@/stores/preferenceStore'
import { makeAnonymousGuest, makeJamSession } from '@/jam/__tests__/fixtures'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'

describe('anonymousGuestStore', () => {
  createHarness({
    beforeEach: () => {
      localStorage.clear()
      anonymousGuestStore.state.guest = null
    },
  })

  const signIn = (token = 'guest-token') => {
    const guest = makeAnonymousGuest()

    anonymousGuestStore.signIn({ token, guest, session: makeJamSession() }, { code: 'ABC234', name: 'Bea' })

    return guest
  }

  it('makes the guest the one the app sends requests as, and remembers them', () => {
    const guest = signIn()
    anonymousGuestStore.state.guest = null

    anonymousGuestStore.restore()

    expect(authService.getApiToken()).toBe('guest-token')
    expect(anonymousGuestStore.state.guest).toEqual(guest)
  })

  it('forgets a guest whose token the app no longer sends', () => {
    signIn()
    authService.setApiToken('a-users-token')

    anonymousGuestStore.restore()

    expect(anonymousGuestStore.active).toBe(false)
  })

  it('signs the guest out but keeps what they typed to join', () => {
    signIn()

    anonymousGuestStore.signOut()

    expect(anonymousGuestStore.active).toBe(false)
    expect(authService.hasApiToken()).toBe(false)
    expect(anonymousGuestStore.lastJoinDetails).toEqual({ code: 'ABC234', name: 'Bea' })
  })

  it('keeps preferences on the device, on top of the defaults', () => {
    anonymousGuestStore.savePreferences({ ...defaultPreferences, volume: 3 })

    expect(anonymousGuestStore.loadPreferences()).toEqual({ ...defaultPreferences, volume: 3 })
  })
})
