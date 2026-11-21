import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test'
import { reactive } from 'vue'
import { createHarness } from '@/__tests__/TestHarness'
import { Filter } from '@/config/hooks'
import { applyFilters } from '@/hooks'
import { http } from '@/services/http'
import { playback } from '@/services/playbackManager'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { playableStore } from '@/stores/playableStore'
import { queueStore } from '@/stores/queueStore'
import { makeJamSession } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { jamPlayback } from '@/jam/services/jamPlayback'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'

describe('registerJam', () => {
  const h = createHarness({
    beforeEach: () => {
      jamStore.reset()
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
})
