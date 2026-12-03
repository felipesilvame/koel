import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { RadioPlaybackService } from '@/services/RadioPlaybackService'
import { playbackManager } from '@/services/playbackManager'
import { queueStore } from '@/stores/queueStore'
import { playableStore } from '@/stores/playableStore'
import { t } from '@/i18n'
import { jamApi } from '@/jam/services/jamApi'
import { jamNotifier } from '@/jam/services/jamNotifier'
import { routeMediaKeysThroughJam } from '@/jam/services/jamPlayback'
import { jamSongBuffer } from '@/jam/services/jamSongBuffer'
import { jamStore } from '@/jam/stores/jamStore'
import {
  AUTO_SYNC_WINDOW_MS,
  expectedPositionMs,
  hasPlaybackJumped,
  isMisaligned,
  MAX_AUTO_SYNCS_PER_SONG,
} from '@/jam/utils/drift'
import type { JamPlaybackState, JamQueuePayload } from '@/jam/types'

const RECONCILE_INTERVAL_MS = 1_000
const HAVE_METADATA = 1
const HAVE_FUTURE_DATA = 3
const DEFAULT_CORRECTION_HOLD_MS = 1_500
const BUFFER_NEXT_SONG_AFTER_SECONDS = 10

/**
 * Browsers can leave a request to play pending for good, as WebKit does while its audio waits for a tap. Every
 * later change of the Jam waits for the render in progress, so it stops waiting on the player after this long.
 */
const PLAYBACK_START_TIMEOUT_MS = 5_000

let rendering: Promise<void> | null = null
let applyingRemoteChange = false
let reconcileTimer: number | undefined
let correctionsHeldUntilMs = 0
let followedState: JamPlaybackState | null = null
let autoSyncsLeft = 0
let autoSyncsAllowedUntilMs = 0
let unplayableSongId: Playable['id'] | null = null

const media = () => localPlayer.media

const isListeningToRadio = () => playbackManager.currentService instanceof RadioPlaybackService

const findQueuedSong = (songId: Playable['id']) => queueStore.all.find(({ id }) => id === songId)

const resolveQueuedSong = async (songId: Playable['id']) => {
  if (!findQueuedSong(songId)) {
    await jamPlayer.refreshQueue()
  }

  return findQueuedSong(songId) ?? null
}

const waitForPlaybackToStart = (starting: Promise<void>) => {
  let timer: number | undefined
  const timeout = new Promise<void>(resolve => {
    timer = window.setTimeout(resolve, PLAYBACK_START_TIMEOUT_MS)
  })

  return Promise.race([starting, timeout]).finally(() => window.clearTimeout(timer))
}

const failedToPlay = (songId: Playable['id'] | null) => songId !== null && songId === unplayableSongId

const noteWhetherAutoplayWasBlocked = (shouldPlay: boolean) => {
  jamStore.state.needsUserGesture = shouldPlay && media().paused && !failedToPlay(queueStore.current?.id ?? null)
}

const allowAutoSyncs = () => {
  autoSyncsLeft = MAX_AUTO_SYNCS_PER_SONG
  autoSyncsAllowedUntilMs = Date.now() + AUTO_SYNC_WINDOW_MS
}

const mayAutoSync = () => autoSyncsLeft > 0 && Date.now() < autoSyncsAllowedUntilMs

const driftFrom = (state: JamPlaybackState) => jamPlayer.positionMs() - expectedPositionMs(state, jamStore.serverNow())

const jumpToPositionOf = (state: JamPlaybackState) => {
  localPlayer.seekTo(expectedPositionMs(state, jamStore.serverNow()) / 1_000)
  jamStore.state.driftMs = null
}

/**
 * WebKit on iOS doesn't load a song until it plays, and loses a seek made before then: the player reports the
 * position it was sent to while the sound starts from the beginning. So that jump is made again once it plays.
 */
const repeatJumpLostWhileLoading = (state: JamPlaybackState, positionSeconds: number) => {
  if (!media().paused && isMisaligned(positionSeconds * 1_000)) {
    jumpToPositionOf(state)
  }
}

const followJump = (state: JamPlaybackState) => {
  isMisaligned(driftFrom(state)) && jumpToPositionOf(state)
  allowAutoSyncs()
}

/**
 * Starting a song can add it to the local queue, which would otherwise be sent to the Jam as a change of
 * its own. The flag only needs to cover the synchronous start of `play()`, where that happens.
 */
const startLocally = async (song: Playable, positionSeconds: number, shouldPlay: boolean) => {
  unplayableSongId = null
  applyingRemoteChange = true
  const starting = localPlayer.play(song, positionSeconds)
  applyingRemoteChange = false

  if (!shouldPlay) {
    song.playback_state = 'Paused'
  }

  await waitForPlaybackToStart(starting)
  noteWhetherAutoplayWasBlocked(shouldPlay)
}

const resumeLocally = async (positionSeconds: number) => {
  localPlayer.seekTo(positionSeconds)
  await waitForPlaybackToStart(localPlayer.resume())
  noteWhetherAutoplayWasBlocked(true)
}

const pauseLocally = async (positionSeconds: number) => {
  if (!media().paused) {
    await localPlayer.pause()
  }

  localPlayer.seekTo(positionSeconds)
}

const stopLocally = async () => {
  if (queueStore.current) {
    await localPlayer.stop()
  }
}

const render = async (state: JamPlaybackState) => {
  const song = state.current_song_id ? await resolveQueuedSong(state.current_song_id) : null

  if (!song) {
    await stopLocally()
    return
  }

  const positionSeconds = expectedPositionMs(state, jamStore.serverNow()) / 1_000

  if (queueStore.current?.id !== song.id || failedToPlay(song.id)) {
    jamStore.state.driftMs = null
    await startLocally(song, positionSeconds, state.is_playing)
    repeatJumpLostWhileLoading(state, positionSeconds)
    allowAutoSyncs()
  } else if (!state.is_playing) {
    await pauseLocally(positionSeconds)
  } else if (media().paused) {
    const seeksBeforeLoading = media().readyState < HAVE_METADATA
    await resumeLocally(positionSeconds)
    seeksBeforeLoading && repeatJumpLostWhileLoading(state, positionSeconds)
    allowAutoSyncs()
  } else if (!followedState || hasPlaybackJumped(followedState, state)) {
    followJump(state)
  } else {
    jamPlayer.measureDrift()
  }

  followedState = state
  routeMediaKeysThroughJam()
}

/**
 * A guest can detach while a song is still loading, so the loop checks again before each render.
 */
const renderLatest = async () => {
  try {
    let renderedState: JamPlaybackState | null

    do {
      renderedState = jamStore.state.playback
      renderedState && !jamStore.state.detached && (await render(renderedState))
    } while (!jamStore.state.detached && renderedState !== jamStore.state.playback)
  } finally {
    rendering = null
  }
}

const isOutOfStep = (state: JamPlaybackState) => {
  if ((queueStore.current?.id ?? null) !== state.current_song_id) {
    return true
  }

  if (!state.current_song_id || jamStore.state.needsUserGesture || failedToPlay(state.current_song_id)) {
    return false
  }

  return state.is_playing === media().paused
}

const bufferNextSong = () => {
  const playing = queueStore.current

  if (playing && media().currentTime >= BUFFER_NEXT_SONG_AFTER_SECONDS) {
    jamSongBuffer.keep(playing, queueStore.next)
  }
}

const reconcile = () => {
  const state = jamStore.state.playback

  const followsTheJam = !jamStore.state.detached && !isListeningToRadio() && Date.now() >= correctionsHeldUntilMs

  if (!state || rendering || !followsTheJam) {
    return
  }

  if (isOutOfStep(state)) {
    rendering = renderLatest()
    return
  }

  jamPlayer.measureDrift()
  bufferNextSong()
}

/**
 * Plays the Jam on this device: turns the Jam's state into actions on the local player and keeps it in step.
 */
export const jamPlayer = {
  get applyingRemoteChange() {
    return applyingRemoteChange
  },

  positionMs() {
    return Math.round((media()?.currentTime ?? 0) * 1_000)
  },

  /**
   * A detached guest keeps the queue they have, and gets the Jam's again when they sync.
   */
  mirrorQueue(payload: JamQueuePayload) {
    if (jamStore.state.detached || payload.version < jamStore.state.queueVersion) {
      return
    }

    jamStore.state.queueVersion = payload.version
    queueStore.replacePlayables(playableStore.syncWithVault(payload.songs))
  },

  async refreshQueue() {
    const session = jamStore.state.session

    if (session && !jamStore.state.detached) {
      this.mirrorQueue(await jamApi.fetchQueue(session.id))
    }
  },

  /**
   * The same state usually arrives twice, in the response to whoever changed it and in the broadcast, and
   * states can arrive out of order, so older versions are ignored. A detached guest keeps the latest state
   * without playing it, ready for when they sync again.
   */
  applyPlayback(state: JamPlaybackState) {
    if (jamStore.state.playback && state.version < jamStore.state.playback.version) {
      return Promise.resolve()
    }

    jamStore.state.playback = state

    if (jamStore.state.detached) {
      return Promise.resolve()
    }

    rendering ??= renderLatest()

    return rendering
  },

  /**
   * Let go of the local player when a guest detaches. Following the Jam again starts from scratch.
   */
  release() {
    followedState = null
    unplayableSongId = null
    jamStore.state.driftMs = null
    jamStore.state.needsUserGesture = false
  },

  /**
   * Take note of how far this device is from the Jam. It only jumps there on its own shortly after a song
   * starts: later on, whoever is listening decides. A player that is still loading keeps its last reading.
   */
  measureDrift() {
    const state = jamStore.state.playback
    const element = media()

    if (!state?.is_playing) {
      jamStore.state.driftMs = null
      return
    }

    if (element.seeking || element.readyState < HAVE_FUTURE_DATA) {
      return
    }

    const driftMs = driftFrom(state)
    jamStore.state.driftMs = driftMs

    if (isMisaligned(driftMs) && mayAutoSync()) {
      autoSyncsLeft--
      jumpToPositionOf(state)
    }
  },

  /**
   * A song that won't play on this device stays silent until the Jam moves, rather than being skipped: skipping
   * here would either move the Jam for everyone or be undone by the reconcile loop, again and again.
   */
  sitOutUnplayableSong(song: Playable) {
    unplayableSongId = song.id
    jamStore.state.needsUserGesture = false
    jamStore.state.driftMs = null
    jamNotifier.notify(t('features.jam.notices.song_unplayable'))
  },

  /** Catch up because the listener asked to. */
  jumpToLive() {
    const state = jamStore.state.playback

    if (state?.is_playing && !jamStore.state.detached) {
      jumpToPositionOf(state)
      allowAutoSyncs()
    }
  },

  /**
   * Keep the reconcile loop from undoing a change made on this device ahead of the Jam confirming it.
   */
  holdCorrections(durationMs = DEFAULT_CORRECTION_HOLD_MS) {
    correctionsHeldUntilMs = Date.now() + durationMs
  },

  async resumeAfterUserGesture() {
    jamStore.state.needsUserGesture = false
    rendering ??= renderLatest()

    await rendering
  },

  startReconciling() {
    this.stopReconciling()
    reconcileTimer = window.setInterval(reconcile, RECONCILE_INTERVAL_MS)
  },

  stopReconciling() {
    window.clearInterval(reconcileTimer)
    reconcileTimer = undefined
  },

  /**
   * Stop playing the Jam and unload its song, so that resuming afterward loads the personal queue's song.
   */
  async stop() {
    this.stopReconciling()
    followedState = null
    unplayableSongId = null
    await stopLocally()

    const element = media()

    if (element) {
      element.removeAttribute('src')
      element.load()
    }

    jamSongBuffer.clear()
    queueStore.all.forEach(playable => (playable.playback_state = 'Stopped'))
  },
}
