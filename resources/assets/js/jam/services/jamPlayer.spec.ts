import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { playableStore } from '@/stores/playableStore'
import { queueStore } from '@/stores/queueStore'
import { makeJamPlaybackState, makeJamSession } from '@/jam/__tests__/fixtures'
import { jamApi } from '@/jam/services/jamApi'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { jamStore } from '@/jam/stores/jamStore'
import { NUDGE_RATE_DELTA } from '@/jam/utils/drift'

describe('jamPlayer', () => {
  let songs: Playable[]

  const h = createHarness({
    beforeEach: () => {
      jamStore.reset()
      playableStore.vault.clear()
      queueStore.clearSilently()
      h.createAudioPlayer()
      localPlayer.activate(document.querySelector<HTMLMediaElement>('#audio-player')!)

      jamStore.state.session = makeJamSession()
      songs = h.factory('song').make(3)
      jamPlayer.mirrorQueue({ version: 1, songs })
    },
  })

  const pretendMediaIs = (properties: Partial<Record<'paused' | 'currentTime' | 'readyState' | 'seeking', unknown>>) =>
    Object.entries(properties).forEach(([property, value]) =>
      Object.defineProperty(localPlayer.media, property, { value, writable: true, configurable: true }),
    )

  it('mirrors the Jam queue but ignores an older one', () => {
    jamPlayer.mirrorQueue({ version: 3, songs: [songs[2], songs[0]] })
    jamPlayer.mirrorQueue({ version: 2, songs: [songs[1]] })

    expect(queueStore.all.map(({ id }) => id)).toEqual([songs[2].id, songs[0].id])
  })

  it('starts the current song where the Jam has got to', async () => {
    h.mock(jamStore, 'serverNow').mockReturnValue(20_000)
    const playMock = h.mock(localPlayer, 'play')

    await jamPlayer.applyPlayback(
      makeJamPlaybackState({
        current_song_id: songs[1].id,
        is_playing: true,
        position_ms: 10_000,
        updated_at_server_ms: 18_000,
      }),
    )

    expect(playMock).toHaveBeenCalledWith(expect.objectContaining({ id: songs[1].id }), 12)
  })

  it('loads the song of a paused Jam without playing it', async () => {
    h.mock(playableStore, 'resolveSourceUrl').mockResolvedValue('http://test/play/song')
    const mediaPlayMock = h.mock(window.HTMLMediaElement.prototype, 'play')

    await jamPlayer.applyPlayback(
      makeJamPlaybackState({ current_song_id: songs[0].id, is_playing: false, position_ms: 30_000 }),
    )

    expect(mediaPlayMock).not.toHaveBeenCalled()
    expect(localPlayer.media.src).toBe('http://test/play/song')
    expect(queueStore.current?.id).toBe(songs[0].id)
    expect(queueStore.current?.playback_state).toBe('Paused')
  })

  it('ignores a state older than the one it applied', async () => {
    const playMock = h.mock(localPlayer, 'play')

    await jamPlayer.applyPlayback(makeJamPlaybackState({ current_song_id: songs[0].id, version: 3 }))
    await jamPlayer.applyPlayback(makeJamPlaybackState({ current_song_id: songs[1].id, version: 2 }))

    expect(playMock).toHaveBeenCalledOnce()
    expect(jamStore.state.playback?.version).toBe(3)
  })

  it('fetches the queue when the song to play is not in it yet', async () => {
    const newSong = h.factory('song').make()
    const fetchQueueMock = h.mock(jamApi, 'fetchQueue').mockResolvedValue({ version: 2, songs: [...songs, newSong] })
    const playMock = h.mock(localPlayer, 'play')
    h.mock(jamStore, 'serverNow').mockReturnValue(5_000)

    await jamPlayer.applyPlayback(
      makeJamPlaybackState({ current_song_id: newSong.id, is_playing: true, updated_at_server_ms: 5_000 }),
    )

    expect(fetchQueueMock).toHaveBeenCalledWith(jamStore.state.session!.id)
    expect(playMock).toHaveBeenCalledWith(expect.objectContaining({ id: newSong.id }), 0)
  })

  it('stops when nothing plays in the Jam', async () => {
    songs[0].playback_state = 'Playing'
    const stopMock = h.mock(localPlayer, 'stop')

    await jamPlayer.applyPlayback(makeJamPlaybackState({ current_song_id: null }))

    expect(stopMock).toHaveBeenCalled()
  })

  it('jumps to the right spot when far off', () => {
    h.mock(jamStore, 'serverNow').mockReturnValue(10_000)
    jamStore.state.playback = makeJamPlaybackState({ current_song_id: songs[0].id, is_playing: true })
    pretendMediaIs({ currentTime: 8, readyState: 4, seeking: false })
    const seekMock = h.mock(localPlayer, 'seekTo')

    jamPlayer.correctDrift()

    expect(seekMock).toHaveBeenCalledWith(10)
    expect(jamStore.state.driftMs).toBe(-2_000)
  })

  it('speeds up slightly when a little behind', () => {
    h.mock(jamStore, 'serverNow').mockReturnValue(10_000)
    jamStore.state.playback = makeJamPlaybackState({ current_song_id: songs[0].id, is_playing: true })
    pretendMediaIs({ currentTime: 9.7, readyState: 4, seeking: false })

    jamPlayer.correctDrift()

    expect(localPlayer.media.playbackRate).toBe(1 + NUDGE_RATE_DELTA)
  })

  it('does not play the Jam for a detached guest but keeps its latest state', async () => {
    jamStore.state.detached = true
    const playMock = h.mock(localPlayer, 'play')
    const state = makeJamPlaybackState({ current_song_id: songs[0].id, is_playing: true, version: 4 })

    await jamPlayer.applyPlayback(state)

    expect(playMock).not.toHaveBeenCalled()
    expect(jamStore.state.playback).toEqual(state)
  })

  it("leaves a detached guest's queue as it is", () => {
    jamStore.state.detached = true

    jamPlayer.mirrorQueue({ version: 5, songs: [songs[2]] })

    expect(queueStore.all).toHaveLength(3)
    expect(jamStore.state.queueVersion).toBe(1)
  })

  it('unloads the Jam song when stopping', async () => {
    localPlayer.media.src = 'http://test/play/song'
    localPlayer.media.playbackRate = 1.04

    await jamPlayer.stop()

    expect(localPlayer.media.getAttribute('src')).toBeNull()
    expect(localPlayer.media.playbackRate).toBe(1)
  })
})
