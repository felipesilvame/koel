import { reactive } from 'vue'
import { authService } from '@/services/authService'
import { defaultPreferences } from '@/stores/preferenceStore'
import { useLocalStorage } from '@/composables/useLocalStorage'
import type { AnonymousGuest, AnonymousGuestAccess, AnonymousGuestJoinDetails } from '@/jam/types'

const CREDENTIALS_KEY = 'jam-anonymous-guest'
const JOIN_DETAILS_KEY = 'jam-anonymous-guest-join'
const PREFERENCES_KEY = 'jam-anonymous-guest-preferences'

interface StoredCredentials {
  guest: AnonymousGuest
  token: string
}

const { get: lsGet, set: lsSet, remove: lsRemove } = useLocalStorage(false)

/**
 * Stored credentials only count while their token is still the one the app sends: logging in or out since
 * has replaced it.
 */
const readCurrentCredentials = () => {
  const credentials = lsGet<StoredCredentials>(CREDENTIALS_KEY)

  return credentials?.token === authService.getApiToken() ? credentials : null
}

/**
 * The anonymous guest using this device, if any. Their token is the app's API token while they listen, so
 * every request carries it. Preferences stay on the device, shared by every guest who joins from it.
 */
export const anonymousGuestStore = {
  state: reactive({
    guest: null as AnonymousGuest | null,
  }),

  get active() {
    return this.state.guest !== null
  },

  restore() {
    const credentials = readCurrentCredentials()

    credentials || lsRemove(CREDENTIALS_KEY)
    this.state.guest = credentials?.guest ?? null
  },

  signIn({ token, guest }: AnonymousGuestAccess, joinDetails: AnonymousGuestJoinDetails) {
    authService.setApiToken(token)
    lsSet(CREDENTIALS_KEY, { guest, token } satisfies StoredCredentials)
    lsSet(JOIN_DETAILS_KEY, joinDetails)

    this.state.guest = guest
  },

  signOut() {
    if (!this.active) {
      return
    }

    lsRemove(CREDENTIALS_KEY)
    authService.destroy()

    this.state.guest = null
  },

  get lastJoinDetails() {
    return lsGet<AnonymousGuestJoinDetails>(JOIN_DETAILS_KEY)
  },

  loadPreferences(): UserPreferences {
    return { ...defaultPreferences, ...lsGet<Partial<UserPreferences>>(PREFERENCES_KEY, {}) }
  },

  savePreferences(preferences: UserPreferences) {
    lsSet(PREFERENCES_KEY, preferences)
  },
}
