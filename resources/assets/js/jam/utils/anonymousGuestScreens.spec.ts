import { describe, expect, it } from 'vite-plus/test'
import { toAnonymousGuestScreen } from '@/jam/utils/anonymousGuestScreens'

describe('toAnonymousGuestScreen', () => {
  it.each<ScreenName>(['Jam', 'Queue', 'Visualizer', 'Radio.Stations', 'Settings'])('shows guests %s', screen => {
    expect(toAnonymousGuestScreen(screen, true)).toBe(screen)
  })

  it.each<ScreenName>(['Home', 'Songs', 'Albums', 'Artist', 'Playlist', '404'])(
    'shows the Jam instead of %s',
    screen => {
      expect(toAnonymousGuestScreen(screen, true)).toBe('Jam')
    },
  )

  it('shows the Jam instead of the radio when the radio is off', () => {
    expect(toAnonymousGuestScreen('Radio.Stations', false)).toBe('Jam')
  })
})
