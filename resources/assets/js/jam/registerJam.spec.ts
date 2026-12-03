import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test'
import { reactive } from 'vue'
import { createHarness } from '@/__tests__/TestHarness'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'
import { http } from '@/services/http'
import { playback } from '@/services/playbackManager'
import { playbackSpeedService } from '@/services/playbackSpeedService'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { playableStore } from '@/stores/playableStore'
import { preferenceStore } from '@/stores/preferenceStore'
import { queueStore } from '@/stores/queueStore'
import { logger } from '@/utils/logger'
import { makeAnonymousGuest, makeJamSession, makeStaticJam, makeStaticJamQuota } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import { jamPlayback } from '@/jam/services/jamPlayback'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { jamSession } from '@/jam/services/jamSession'
import { roomTheme } from '@/jam/services/roomTheme'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import type { PreferenceRow } from '@/components/profile-preferences/PreferencesForm.vue'

describe('registerJam', () => {
  const h = createHarness({
    beforeEach: () => {
      jamStore.reset()
      anonymousGuestStore.state.guest = null
      playableStore.vault.clear()
      h.createAudioPlayer()
      vi.useFakeTimers()
    },
  })

  beforeAll(() => registerJam())

  afterEach(() => {
    vi.runOnlyPendingTimers()
    vi.useRealTimers()
  })

  const joinAJam = () => (jamStore.state.session = makeJamSession())

  const playSong = () => {
    const [song] = playableStore.syncWithVault(h.factory('song').make())
    song.playback_state = 'Playing'
    queueStore.state.playables = reactive([song])

    return song
  }

  it('hands out the Jam player only while in a Jam', () => {
    expect(playback()).toBe(localPlayer)

    joinAJam()

    expect(playback()).toBe(jamPlayback)
  })

  it('reports the end of a song to the Jam instead of moving on', () => {
    playback()
    joinAJam()
    const song = playSong()
    const reportMock = h.mock(jamSession, 'reportEnded')
    const playNextMock = h.mock(localPlayer, 'playNext')

    localPlayer.media.dispatchEvent(new Event('ended'))

    expect(reportMock).toHaveBeenCalledWith(song)
    expect(playNextMock).not.toHaveBeenCalled()
  })

  it("lets a detached guest's player move on by itself at the end of a song", () => {
    playback()
    joinAJam()
    jamStore.state.detached = true
    playSong()
    const reportMock = h.mock(jamSession, 'reportEnded')
    const playNextMock = h.mock(localPlayer, 'playNext')

    localPlayer.media.dispatchEvent(new Event('ended'))

    expect(reportMock).not.toHaveBeenCalled()
    expect(playNextMock).toHaveBeenCalled()
  })

  it('stays on a song that fails to play instead of skipping it', () => {
    playback()
    joinAJam()
    const song = playSong()
    const sitOutMock = h.mock(jamPlayer, 'sitOutUnplayableSong')
    const playNextMock = h.mock(localPlayer, 'playNext')
    h.mock(logger, 'error')

    localPlayer.media.dispatchEvent(new Event('error'))

    expect(sitOutMock).toHaveBeenCalledWith(song)
    expect(playNextMock).not.toHaveBeenCalled()
  })

  it("lets a detached guest's player skip a song that fails to play", async () => {
    playback()
    joinAJam()
    jamStore.state.detached = true
    playSong()
    const sitOutMock = h.mock(jamPlayer, 'sitOutUnplayableSong')
    const playNextMock = h.mock(localPlayer, 'playNext')
    h.mock(logger, 'error')

    localPlayer.media.dispatchEvent(new Event('error'))

    await vi.waitFor(() => expect(playNextMock).toHaveBeenCalled())
    expect(sitOutMock).not.toHaveBeenCalled()
  })

  it("hands a detached guest's requests straight to the local player", () => {
    joinAJam()

    expect(playback().pause).not.toBe(localPlayer.pause)

    jamStore.state.detached = true

    expect(playback().pause).toBe(localPlayer.pause)
  })

  it('sends queue changes to the Jam and keeps the personal queue from being saved over', () => {
    joinAJam()
    const putMock = h.mock(http, 'put')
    const pushMock = h.mock(jamSession, 'pushQueue')
    const song = h.factory('song').make()

    queueStore.queue(song)
    vi.runAllTimers()

    expect(pushMock).toHaveBeenCalledWith(queueStore.all)
    expect(putMock).not.toHaveBeenCalledWith('queue/state', expect.anything())
  })

  it('does not save the playback position as the personal one', async () => {
    playback()
    joinAJam()
    playSong()
    const putMock = h.mock(http, 'put')

    await localPlayer.pause()

    expect(putMock).not.toHaveBeenCalledWith('queue/playback-status', expect.anything())
  })

  it('turns crossfading off', () => {
    expect(applyFilters(Filter.CROSSFADE_DURATION, 5)).toBe(5)

    joinAJam()

    expect(applyFilters(Filter.CROSSFADE_DURATION, 5)).toBe(0)
  })

  it('plays at normal speed, whatever the preferences say', () => {
    const song = h.factory('song').make()
    preferenceStore.music_playback_speed = 1.5

    expect(playbackSpeedService.getSpeed(song)).toBe(1.5)

    joinAJam()

    expect(playbackSpeedService.getSpeed(song)).toBe(1)
  })
  describe('static Jams in the settings', () => {
    const accountTabIds = () => applyFilters<{ id: string }[]>(Filter.ACCOUNT_SETTINGS_TABS, []).map(({ id }) => id)
    const serverTabIds = () => applyFilters<{ id: string }[]>(Filter.SERVER_SETTINGS_TABS, []).map(({ id }) => id)

    it('show up for users an admin lets have them', () => {
      h.actingAsUser()
      staticJamStore.state.quota = makeStaticJamQuota({ can_create_static_jams: false })
      expect(accountTabIds()).not.toContain('static-jams')

      staticJamStore.state.quota = makeStaticJamQuota()
      expect(accountTabIds()).toContain('static-jams')
      expect(serverTabIds()).not.toContain('all-static-jams')
    })

    it('show up for owners who lost the permission, to delete what they have', () => {
      h.actingAsUser()
      staticJamStore.state.quota = makeStaticJamQuota({ can_create_static_jams: false })
      staticJamStore.state.own = [makeStaticJam()]

      expect(accountTabIds()).toContain('static-jams')

      staticJamStore.state.own = []
    })

    it("show admins everyone's", () => {
      h.actingAsAdmin()

      expect(serverTabIds()).toContain('all-static-jams')
    })
  })

  describe('for an anonymous guest', () => {
    const joinAsAnonymousGuest = () => {
      anonymousGuestStore.state.guest = makeAnonymousGuest()

      return joinAJam()
    }

    it("keeps intercepting a detached guest's requests, so that playing catches up with the Jam", () => {
      joinAsAnonymousGuest()
      jamStore.state.detached = true
      const listenLiveMock = h.mock(jamSession, 'listenLive')

      playback().resume()

      expect(listenLiveMock).toHaveBeenCalled()
    })

    it('has the Jam answer library requests', () => {
      expect(applyFilters(Filter.API_ENDPOINT, 'artists/123', 'get')).toBe('artists/123')

      const session = joinAsAnonymousGuest()

      expect(applyFilters(Filter.API_ENDPOINT, 'artists/123', 'get')).toBe(`jam/${session.id}/artists/123`)
    })

    it('keeps preferences on the device', () => {
      joinAsAnonymousGuest()
      const patchMock = h.mock(http, 'patch')

      preferenceStore.set('volume', 1)

      expect(patchMock).not.toHaveBeenCalled()
      expect(anonymousGuestStore.loadPreferences().volume).toBe(1)
    })

    it("does not keep a room's theme as a preference", () => {
      joinAsAnonymousGuest()
      preferenceStore.state.theme = 'oak'
      roomTheme.apply('violet')

      preferenceStore.set('volume', 2)

      expect(anonymousGuestStore.loadPreferences().theme).toBe('oak')
      roomTheme.restore()
    })

    it('offers leaving the Jam instead of logging out', () => {
      joinAsAnonymousGuest()
      const leaveMock = h.mock(anonymousGuestSession, 'leave')
      const items = applyFilters<ContextMenuAction[]>(Filter.PROFILE_MENU_ITEMS, [
        { id: 'profile', label: () => 'Settings', action: () => {} },
        { id: 'logout', label: () => 'Log Out', action: () => {} },
      ])

      expect(items.map(({ label }) => label())).toEqual(['Preferences', 'Leave the Jam'])

      items[1].action()

      expect(leaveMock).toHaveBeenCalled()
    })

    it('shows only the preferences that matter to someone who listens', () => {
      joinAsAnonymousGuest()
      const rows = ['continuous_playback', 'stream_lossless_when_supported', 'crossfade'].map(
        id => ({ id, component: {} }) as PreferenceRow,
      )

      expect(applyFilters(Filter.PREFERENCE_ROWS, rows).map(({ id }) => id)).toEqual(['stream_lossless_when_supported'])
    })
  })
})
