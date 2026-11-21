import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { authService } from '@/services/authService'
import { commonStore } from '@/stores/commonStore'
import { defaultPreferences, preferenceStore } from '@/stores/preferenceStore'
import { userStore } from '@/stores/userStore'
import { makeAnonymousGuest, makeJamSession } from '@/jam/__tests__/fixtures'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import { jamApi } from '@/jam/services/jamApi'
import { jamSession } from '@/jam/services/jamSession'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'

describe('anonymousGuestSession', () => {
  const h = createHarness({
    beforeEach: () => {
      localStorage.clear()
      jamStore.reset()
      anonymousGuestStore.state.guest = null
    },
  })

  it('joins with a code and a name', async () => {
    const guest = makeAnonymousGuest()
    const joinMock = h
      .mock(jamApi, 'joinAnonymously')
      .mockResolvedValue({ token: 'guest-token', guest, session: makeJamSession() })

    await anonymousGuestSession.join({ code: 'ABC234', name: 'Bea' })

    expect(joinMock).toHaveBeenCalledWith('ABC234', 'Bea')
    expect(anonymousGuestStore.state.guest).toEqual(guest)
    expect(authService.getApiToken()).toBe('guest-token')
  })

  it('sets the app up for the guest and follows their Jam', async () => {
    const guest = makeAnonymousGuest({ name: 'Bea' })
    anonymousGuestStore.state.guest = guest
    anonymousGuestStore.savePreferences({ ...defaultPreferences, volume: 2 })
    h.mock(jamApi, 'fetchAnonymousGuestProfile').mockResolvedValue({
      guest,
      uses_radio: false,
      uses_musicbrainz: false,
      uses_last_fm: true,
      uses_spotify: false,
      supports_transcoding: true,
    })
    const resumeMock = h
      .mock(jamSession, 'resume')
      .mockImplementation(async () => void (jamStore.state.session = makeJamSession()))

    await anonymousGuestSession.start()

    expect(resumeMock).toHaveBeenCalled()
    expect(userStore.current).toMatchObject({ id: guest.id, name: 'Bea', role: 'guest', abilities: [] })
    expect(commonStore.state.uses_radio).toBe(false)
    expect(commonStore.state.uses_last_fm).toBe(true)
    expect(preferenceStore.volume).toBe(2)
    expect(anonymousGuestStore.active).toBe(true)
  })

  it('signs out a guest whose Jam has ended', async () => {
    const guest = makeAnonymousGuest()
    anonymousGuestStore.state.guest = guest
    h.mock(jamApi, 'fetchAnonymousGuestProfile').mockResolvedValue({
      guest,
      uses_radio: true,
      uses_musicbrainz: false,
      uses_last_fm: false,
      uses_spotify: false,
      supports_transcoding: false,
    })
    h.mock(jamSession, 'resume')

    await anonymousGuestSession.start()

    expect(anonymousGuestStore.active).toBe(false)
  })
})
