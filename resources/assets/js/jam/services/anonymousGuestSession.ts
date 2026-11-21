import isMobile from 'ismobilejs'
import { commonStore } from '@/stores/commonStore'
import { preferenceStore } from '@/stores/preferenceStore'
import { themeStore } from '@/stores/themeStore'
import { userStore } from '@/stores/userStore'
import { jamApi } from '@/jam/services/jamApi'
import { jamSession } from '@/jam/services/jamSession'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'
import type { AnonymousGuest, AnonymousGuestJoinDetails, AnonymousGuestProfile } from '@/jam/types'

let themeApplied = false

/**
 * Koel's components expect a signed-in user, so the guest stands in as one who can do nothing on their own.
 */
const asCurrentUser = (guest: AnonymousGuest, preferences: UserPreferences): CurrentUser => ({
  type: 'users',
  id: guest.id,
  name: guest.name,
  email: '',
  is_prospect: false,
  avatar: guest.avatar,
  role: 'guest',
  sso_provider: null,
  sso_id: null,
  preferences,
  abilities: [],
  subsonic_api_key: '',
  two_factor: false,
  has_password: false,
  permissions: {
    edit: false,
    delete: false,
  },
})

/**
 * Stands in for Koel's initial data, which only signed-in users get.
 */
const prepareAppForGuest = ({ guest, supports_transcoding, ...features }: AnonymousGuestProfile) => {
  const preferences = anonymousGuestStore.loadPreferences()

  Object.assign(commonStore.state, {
    ...features,
    cdn_url: window.KOEL.base_url,
    uses_podcasts: false,
    supports_transcoding: supports_transcoding && isMobile.any,
  })

  userStore.init(asCurrentUser(guest, preferences))
  preferenceStore.init(preferences)

  const theme = preferences.theme ?? undefined

  themeApplied ? themeStore.setTheme(theme) : themeStore.init(theme)
  themeApplied = true
}

export const anonymousGuestSession = {
  async join(details: AnonymousGuestJoinDetails) {
    anonymousGuestStore.signIn(await jamApi.joinAnonymously(details.code, details.name), details)
  },

  /**
   * Set the app up for the guest and follow their Jam. A guest whose Jam ended meanwhile is signed out.
   */
  async start() {
    prepareAppForGuest(await jamApi.fetchAnonymousGuestProfile())
    await jamSession.resume()

    jamStore.active || anonymousGuestStore.signOut()
  },

  async leave() {
    if (jamStore.active) {
      await jamSession.leave()
      return
    }

    anonymousGuestStore.signOut()
  },
}
