import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { playableStore } from '@/stores/playableStore'
import { queueStore } from '@/stores/queueStore'
import { makeJamPlaybackState, makeJamSession } from '@/jam/__tests__/fixtures'
import { jamApi } from '@/jam/services/jamApi'
import { jamNotifier } from '@/jam/services/jamNotifier'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { jamStore } from '@/jam/stores/jamStore'
import type { JamPlaybackState } from '@/jam/types'
import { jamSongBuffer } from '@/jam/services/jamSongBuffer'
import { AUTO_SYNC_WINDOW_MS, MAX_AUTO_SYNCS_PER_SONG } from '@/jam/utils/drift'

describe('jamPlayer', () => {
  let songs: Playable[]

  const h = createHarness({
    beforeEach: () => {
      jamStore.reset()
      jamPlayer.release()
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

  const startPlayingWhenAsked = () =>
    h.mock(localPlayer, 'play').mockImplementation(async (song: Playable) => {
      song.playback_state = 'Playing'
      pretendMediaIs({ paused: false, readyState: 4 })
    })

  it('jumps to the Jam again once a song joined midway plays', async () => {
    h.mock(jamStore, 'serverNow').mockReturnValue(20_000)
    startPlayingWhenAsked()
    const seekMock = h.mock(localPlayer, 'seekTo')

    await jamPlayer.applyPlayback(
      makeJamPlaybackState({
        current_song_id: songs[1].id,
        is_playing: true,
        position_ms: 10_000,
        updated_at_server_ms: 18_000,
      }),
    )

    expect(seekMock).toHaveBeenCalledWith(12)
  })

  it('does not jump again when a song starts near its beginning', async () => {
    h.mock(jamStore, 'serverNow').mockReturnValue(10_300)
    startPlayingWhenAsked()
    const seekMock = h.mock(localPlayer, 'seekTo')

    await jamPlayer.applyPlayback(
      makeJamPlaybackState({ current_song_id: songs[1].id, is_playing: true, updated_at_server_ms: 10_000 }),
    )

    expect(seekMock).not.toHaveBeenCalled()
  })

  const resumeWithMediaLoaded = async (readyState: number) => {
    h.mock(jamStore, 'serverNow').mockReturnValue(10_000)
    songs[0].playback_state = 'Paused'
    pretendMediaIs({ paused: true, readyState })
    h.mock(localPlayer, 'resume').mockImplementation(async () => pretendMediaIs({ paused: false, readyState: 4 }))
    const seekMock = h.mock(localPlayer, 'seekTo')

    await jamPlayer.applyPlayback(playingState({ position_ms: 30_000, updated_at_server_ms: 10_000 }))

    return seekMock
  }

  it('jumps to the Jam again once it resumes a song it had not loaded', async () => {
    const seekMock = await resumeWithMediaLoaded(0)

    expect(seekMock).toHaveBeenCalledTimes(2)
    expect(seekMock).toHaveBeenLastCalledWith(30)
  })

  it('jumps only once when it resumes a song it had loaded', async () => {
    const seekMock = await resumeWithMediaLoaded(1)

    expect(seekMock).toHaveBeenCalledOnce()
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

  const playingState = (overrides: Partial<JamPlaybackState> = {}) =>
    makeJamPlaybackState({ current_song_id: songs[0].id, is_playing: true, ...overrides })

  const playAlong = async (currentTime: number, serverNowMs = 10_000) => {
    h.mock(jamStore, 'serverNow').mockReturnValue(serverNowMs)
    songs[0].playback_state = 'Playing'
    pretendMediaIs({ paused: false, currentTime, readyState: 4, seeking: false })
    const seekMock = h.mock(localPlayer, 'seekTo')

    await jamPlayer.applyPlayback(playingState())

    return seekMock
  }

  it('catches up on its own only a couple of times after a song starts', async () => {
    const seekMock = await playAlong(10)

    pretendMediaIs({ currentTime: 7 })
    Array.from({ length: MAX_AUTO_SYNCS_PER_SONG + 1 }, () => jamPlayer.measureDrift())

    expect(seekMock).toHaveBeenCalledTimes(MAX_AUTO_SYNCS_PER_SONG)
    expect(seekMock).toHaveBeenCalledWith(10)
  })

  it('leaves a player that drifts later in the song alone', async () => {
    vi.useFakeTimers()
    const seekMock = await playAlong(10)

    vi.advanceTimersByTime(AUTO_SYNC_WINDOW_MS)
    pretendMediaIs({ currentTime: 2 })
    jamPlayer.measureDrift()

    expect(seekMock).not.toHaveBeenCalled()
    expect(jamStore.state.driftMs).toBe(-8_000)
    vi.useRealTimers()
  })

  it('keeps its last reading while the player is loading', async () => {
    await playAlong(10)
    jamStore.state.driftMs = -7_000
    pretendMediaIs({ readyState: 2 })

    jamPlayer.measureDrift()

    expect(jamStore.state.driftMs).toBe(-7_000)
  })

  it('follows when someone moves the song to another spot', async () => {
    vi.useFakeTimers()
    const seekMock = await playAlong(10)
    vi.advanceTimersByTime(AUTO_SYNC_WINDOW_MS)

    await jamPlayer.applyPlayback(playingState({ position_ms: 13_000, updated_at_server_ms: 10_000, version: 2 }))

    expect(seekMock).toHaveBeenCalledWith(13)
    vi.useRealTimers()
  })

  it('follows later changes when the player never finishes starting', async () => {
    vi.useFakeTimers()
    h.mock(jamStore, 'serverNow').mockReturnValue(10_000)
    songs[0].playback_state = 'Paused'
    pretendMediaIs({ paused: true })
    h.mock(localPlayer, 'resume').mockReturnValue(new Promise(() => {}))
    const pauseMock = h.mock(localPlayer, 'pause')

    const resuming = jamPlayer.applyPlayback(playingState())
    await vi.advanceTimersByTimeAsync(5_000)
    await resuming

    pretendMediaIs({ paused: false })
    await jamPlayer.applyPlayback(
      makeJamPlaybackState({ current_song_id: songs[0].id, is_playing: false, position_ms: 4_000, version: 2 }),
    )

    expect(pauseMock).toHaveBeenCalled()
    vi.useRealTimers()
  })

  describe('with a song that fails to play on this device', () => {
    const failToPlay = () =>
      h.mock(localPlayer, 'play').mockImplementation(async (song: Playable) => {
        song.playback_state = 'Playing'
        pretendMediaIs({ paused: true })
        jamPlayer.sitOutUnplayableSong(song)
      })

    it('waits for the Jam to move instead of retrying it', async () => {
      vi.useFakeTimers()
      h.mock(jamNotifier, 'notify')
      const playMock = failToPlay()
      const resumeMock = h.mock(localPlayer, 'resume')

      await jamPlayer.applyPlayback(playingState())
      jamPlayer.startReconciling()
      await vi.advanceTimersByTimeAsync(5_000)

      expect(playMock).toHaveBeenCalledOnce()
      expect(resumeMock).not.toHaveBeenCalled()
      expect(jamStore.state.needsUserGesture).toBe(false)

      jamPlayer.stopReconciling()
      vi.useRealTimers()
    })

    it('loads it again when the Jam moves within it', async () => {
      h.mock(jamNotifier, 'notify')
      const playMock = failToPlay()

      await jamPlayer.applyPlayback(playingState())
      await jamPlayer.applyPlayback(playingState({ position_ms: 30_000, version: 2 }))

      expect(playMock).toHaveBeenCalledTimes(2)
    })

    it('tells the listener', () => {
      const notifyMock = h.mock(jamNotifier, 'notify')

      jamPlayer.sitOutUnplayableSong(songs[0])

      expect(notifyMock).toHaveBeenCalledOnce()
    })
  })

  it('catches up when the listener asks to', async () => {
    const seekMock = await playAlong(10)
    pretendMediaIs({ currentTime: 3 })

    jamPlayer.jumpToLive()

    expect(seekMock).toHaveBeenCalledWith(10)
    expect(jamStore.state.driftMs).toBeNull()
  })

  it('buffers the next song once the playing one is under way', () => {
    vi.useFakeTimers()
    const keepMock = h.mock(jamSongBuffer, 'keep')
    songs[0].playback_state = 'Playing'
    jamStore.state.playback = playingState()
    h.mock(jamStore, 'serverNow').mockReturnValue(30_000)
    pretendMediaIs({ paused: false, currentTime: 30, readyState: 4, seeking: false })

    jamPlayer.startReconciling()
    vi.advanceTimersByTime(1_000)

    expect(keepMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: songs[0].id }),
      expect.objectContaining({ id: songs[1].id }),
    )

    jamPlayer.stopReconciling()
    vi.useRealTimers()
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
    const clearBufferMock = h.mock(jamSongBuffer, 'clear')

    await jamPlayer.stop()

    expect(localPlayer.media.getAttribute('src')).toBeNull()
    expect(clearBufferMock).toHaveBeenCalled()
  })
})
