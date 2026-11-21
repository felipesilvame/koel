import type { Route } from '@/router'
import { authService } from '@/services/authService'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'

export const ANONYMOUS_GUEST_LAYOUT = 'jam-guest'

/**
 * Where the login screen would show, an anonymous guest gets their own limited interface instead, and
 * someone without a token who opens an invite link gets the form to join as a guest.
 */
export const resolveAnonymousGuestLayout = (layout: string, route: Route | null) => {
  if (layout !== 'auth') {
    return layout
  }

  if (anonymousGuestStore.active) {
    return ANONYMOUS_GUEST_LAYOUT
  }

  return route?.name === 'jam.join' && !authService.hasApiToken() ? ANONYMOUS_GUEST_LAYOUT : layout
}
