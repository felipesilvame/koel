const ANONYMOUS_GUEST_SCREENS = ['Jam', 'Queue', 'Visualizer', 'Radio.Stations', 'Settings'] as const

export type AnonymousGuestScreen = (typeof ANONYMOUS_GUEST_SCREENS)[number]

const isAnonymousGuestScreen = (screen: ScreenName): screen is AnonymousGuestScreen =>
  (ANONYMOUS_GUEST_SCREENS as readonly ScreenName[]).includes(screen)

/**
 * Anonymous guests can't reach the library, so every other screen shows them the Jam, as does the radio when
 * the install has turned it off.
 */
export const toAnonymousGuestScreen = (screen: ScreenName, usesRadio: boolean): AnonymousGuestScreen => {
  if (!isAnonymousGuestScreen(screen) || (screen === 'Radio.Stations' && !usesRadio)) {
    return 'Jam'
  }

  return screen
}
