import { shuffle } from 'lodash-es'
import { t } from '@/i18n'
import { http, isHttpError } from '@/services/http'
import { playback, playbackManager } from '@/services/playbackManager'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { RadioPlaybackService } from '@/services/RadioPlaybackService'
import { commonStore } from '@/stores/commonStore'
import { queueStore } from '@/stores/queueStore'
import { userStore } from '@/stores/userStore'
import { getHttpErrorMessage } from '@/composables/useErrorHandler'
import { arrayify } from '@/utils/helpers'
import { lastWriteWins } from '@/utils/lastWriteWins'
import { logger } from '@/utils/logger'
import { jamApi } from '@/jam/services/jamApi'
import { jamChannel } from '@/jam/services/jamChannel'
import type { JamChannelHandlers } from '@/jam/services/jamChannel'
import { jamClock } from '@/jam/services/jamClock'
import { jamNotifier } from '@/jam/services/jamNotifier'
import type { JamPlaybackCommands } from '@/jam/services/jamPlayback'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'
import type {
  JamDeviceSyncPayload,
  JamParticipant,
  JamPlaybackCommand,
  JamSession,
  JamSessionSettings,
  JamSyncPayload,
} from '@/jam/types'

/** How often to catch up over HTTP, in case a broadcast was missed or no realtime connection is configured. */
const POLL_INTERVAL_WITHOUT_REALTIME_MS = 5_000
const POLL_INTERVAL_WITH_REALTIME_MS = 30_000

let pollTimer: number | undefined
let pendingQueue: Playable['id'][] | null = null
let pushingQueue: Promise<void> | null = null

const sessionId = () => jamStore.state.session!.id

const FORBIDDEN_OR_NOT_FOUND = [403, 404]

/** The Jam ended, or the host removed the user, while no broadcast could say so. */
const isSessionGone = (error: unknown) => isHttpError(error) && FORBIDDEN_OR_NOT_FOUND.includes(error.response.status)

const applySync = (payload: JamSyncPayload) => {
  jamStore.state.session = payload.session
  jamPlayer.mirrorQueue(payload.queue)

  return jamPlayer.applyPlayback(payload.playback)
}

const noteWhetherThisDeviceListensOnly = (payload: JamDeviceSyncPayload) => {
  if (payload.listens_only && !jamStore.state.listensOnly) {
    jamNotifier.notify(t('features.jam.notices.listening_on_another_device'))
  }

  jamStore.state.listensOnly = payload.listens_only
}

const resync = async () => {
  if (!jamStore.active) {
    return
  }

  try {
    const payload = await jamApi.sync(sessionId())

    noteWhetherThisDeviceListensOnly(payload)
    await applySync(payload)
  } catch (error: unknown) {
    if (isSessionGone(error)) {
      jamNotifier.notify(t('features.jam.notices.no_longer_in_jam'))
      await jamSession.exit()
      return
    }

    logger.warn(error)
  }
}

const pollIntervalMs = () =>
  jamStore.state.connection === 'connected' ? POLL_INTERVAL_WITH_REALTIME_MS : POLL_INTERVAL_WITHOUT_REALTIME_MS

const schedulePoll = () => {
  window.clearTimeout(pollTimer)

  pollTimer = window.setTimeout(async () => {
    await jamClock.calibrateIfStale()
    await resync()
    jamStore.active && schedulePoll()
  }, pollIntervalMs())
}

const resyncWhenTabIsBack = () => document.visibilityState === 'visible' && resync()

/**
 * Closing or reloading the page leaves the Jam. A host leaving without handing over ends it for everyone,
 * unless it is a static one: the server takes care of that. An anonymous guest stops existing once they leave, so the page comes back
 * to the join form rather than to a guest the server no longer knows.
 */
const leaveWithThePage = () => {
  if (!jamStore.active) {
    return
  }

  jamApi.leaveOnPageClose(sessionId()).catch(logger.warn)
  jamStore.isAnonymousGuest && anonymousGuestStore.signOut()
}

/** Closing the page ends the Jam for everyone when the host does it, so the browser asks first. */
const askHostBeforeClosing = (event: BeforeUnloadEvent) => {
  if (!jamStore.isHost || jamStore.isStatic || jamStore.state.listensOnly) {
    return
  }

  event.preventDefault()
  event.returnValue = ''
}

/**
 * A page the browser kept in its back-forward cache comes back still thinking it is in the Jam, which it
 * left on the way out: the resync finds that out and exits.
 */
const resyncWhenRestoredFromCache = (event: PageTransitionEvent) => event.persisted && resync()

const watchPageLifecycle = () => {
  document.addEventListener('visibilitychange', resyncWhenTabIsBack)
  window.addEventListener('beforeunload', askHostBeforeClosing)
  window.addEventListener('pagehide', leaveWithThePage)
  window.addEventListener('pageshow', resyncWhenRestoredFromCache)
}

const unwatchPageLifecycle = () => {
  document.removeEventListener('visibilitychange', resyncWhenTabIsBack)
  window.removeEventListener('beforeunload', askHostBeforeClosing)
  window.removeEventListener('pagehide', leaveWithThePage)
  window.removeEventListener('pageshow', resyncWhenRestoredFromCache)
}

const control = async (command: JamPlaybackCommand) => {
  try {
    await jamPlayer.applyPlayback(await jamApi.control(sessionId(), command))
  } catch (error: unknown) {
    jamNotifier.notify(getHttpErrorMessage(error))
  }
}

/** Dragging the progress bar seeks on every move, so only the latest position waiting is sent. */
const sendLatestSeek = lastWriteWins((positionMs: number) => control({ action: 'seek', position_ms: positionMs }))

/**
 * The seek shows up on this device right away rather than after the round trip, which makes dragging the
 * progress bar feel normal.
 */
const seekTo = async (positionSeconds: number) => {
  const positionMs = Math.max(0, Math.round(positionSeconds * 1_000))

  localPlayer.seekTo(positionMs / 1_000)
  jamPlayer.holdCorrections()

  await sendLatestSeek(positionMs)
}

const playInJam = (playable: Playable, positionSeconds = 0) =>
  control({ action: 'play', song_id: playable.id, position_ms: Math.round(positionSeconds * 1_000) })

const queueAndPlayInJam = async (playables: Playable[], shuffled: boolean) => {
  const songIds = (shuffled ? shuffle(playables) : playables).map(({ id }) => id)

  if (songIds.length) {
    await applySync(await jamApi.replaceQueue(sessionId(), songIds, songIds[0]))
  }
}

const listenAlone = () => {
  if (jamStore.state.detached) {
    return
  }

  jamStore.state.detached = true
  jamPlayer.release()
  jamNotifier.notify(
    jamStore.isAnonymousGuest
      ? t('features.jam.notices.listening_alone_as_guest')
      : t('features.jam.notices.listening_alone'),
  )
}

const isListeningToRadio = () => playbackManager.currentService instanceof RadioPlaybackService

/**
 * Whoever controls the Jam acts on it. A guest who doesn't can still pause or skip for themselves: the action
 * plays out on this device only, which stops following the Jam until they sync again.
 */
const controlJamOrListenAlone = async (actOnJam: () => Promise<void>, actLocally: () => Promise<void> | void) => {
  if (jamStore.canControl) {
    await actOnJam()
    return
  }

  listenAlone()
  await actLocally()
}

const sendPendingQueue = async () => {
  while (pendingQueue && jamStore.active) {
    const songIds = pendingQueue
    pendingQueue = null

    try {
      const payload = await jamApi.replaceQueue(sessionId(), songIds)
      pendingQueue || (await applySync(payload))
    } catch (error: unknown) {
      jamNotifier.notify(getHttpErrorMessage(error))
      await resync()
    }
  }

  pushingQueue = null
}

/**
 * The personal queue is never saved while in a Jam, so the server still holds it as it was before joining.
 */
const restorePersonalQueue = async () => {
  try {
    const savedState = await http.silently.get<QueueState>('queue/state')

    commonStore.state.queue_state = savedState
    queueStore.init(savedState)
  } catch (error: unknown) {
    logger.error(error)
    queueStore.clearSilently()
  }
}

const isStillParticipant = (session: JamSession) => session.participants.some(({ id }) => id === userStore.current.id)

const removeFromJam = (participant: JamParticipant) =>
  participant.role === 'anonymous-guest'
    ? jamApi.removeAnonymousGuest(sessionId(), participant.id)
    : jamApi.removeParticipant(sessionId(), participant.id)

const channelHandlers: JamChannelHandlers = {
  onPlayback: state => jamPlayer.applyPlayback(state),
  onQueueChanged: version => version > jamStore.state.queueVersion && jamPlayer.refreshQueue().catch(logger.warn),
  onSessionUpdated: session => {
    if (isStillParticipant(session)) {
      jamStore.state.session = session
      jamStore.canControl && jamSession.goLive()
      return
    }

    jamNotifier.notify(t('features.jam.notices.no_longer_in_jam'))
    jamSession.exit()
  },
  onSessionClosed: () => {
    jamNotifier.notify(t('features.jam.notices.ended'))
    jamSession.exit()
  },
  onMembers: members => (jamStore.state.onlineParticipantIds = members.map(({ id }) => id)),
  onMemberJoined: ({ id }) => {
    jamStore.state.onlineParticipantIds = [...new Set([...jamStore.state.onlineParticipantIds, id])]
  },
  onMemberLeft: ({ id }) => {
    jamStore.state.onlineParticipantIds = jamStore.state.onlineParticipantIds.filter(onlineId => onlineId !== id)
  },
  onConnectionStatus: status => (jamStore.state.connection = status),
  onReconnected: () => resync(),
}

/**
 * Starting a Jam carries on with what the host was listening to.
 */
const seedWithLocalQueue = async () => {
  const songIds = queueStore.all.map(({ id }) => id)
  const current = queueStore.current

  if (!songIds.length) {
    return
  }

  await jamApi.replaceQueue(sessionId(), songIds)

  if (!current) {
    return
  }

  const positionMs = jamPlayer.positionMs()
  await jamApi.control(sessionId(), { action: 'play', song_id: current.id, position_ms: positionMs })

  if (current.playback_state !== 'Playing') {
    await jamApi.control(sessionId(), { action: 'pause', position_ms: positionMs })
  }
}

const enter = async (session: JamSession, { seedFromLocalQueue = false } = {}) => {
  if (jamStore.active) {
    await jamSession.exit({ restoreQueue: false })
  }

  jamStore.state.session = session
  playbackManager.useQueuePlayback()

  await jamClock.calibrate()
  seedFromLocalQueue && (await seedWithLocalQueue())
  await resync()

  await jamChannel.connect(session.id, channelHandlers)
  jamPlayer.startReconciling()
  schedulePoll()
  watchPageLifecycle()
}

export const jamPlaybackCommands: JamPlaybackCommands = {
  play: (playable, position) =>
    controlJamOrListenAlone(
      () => playInJam(playable, position),
      () => localPlayer.play(playable, position),
    ),
  queueAndPlay: (playables, shuffled = false) =>
    controlJamOrListenAlone(
      () => queueAndPlayInJam(arrayify(playables), shuffled),
      () => localPlayer.queueAndPlay(playables, shuffled),
    ),
  pause: () =>
    controlJamOrListenAlone(
      () => control({ action: 'pause', position_ms: jamPlayer.positionMs() }),
      () => localPlayer.pause(),
    ),
  resume: () =>
    controlJamOrListenAlone(
      () => control({ action: 'resume' }),
      () => localPlayer.resume(),
    ),
  stop: () =>
    controlJamOrListenAlone(
      () => control({ action: 'pause', position_ms: jamPlayer.positionMs() }),
      () => localPlayer.stop(),
    ),
  playNext: () =>
    controlJamOrListenAlone(
      () => control({ action: 'next' }),
      () => localPlayer.playNext(),
    ),
  playPrev: () =>
    controlJamOrListenAlone(
      () => control({ action: 'previous' }),
      () => localPlayer.playPrev(),
    ),
  seekTo: position =>
    controlJamOrListenAlone(
      () => seekTo(position),
      () => localPlayer.seekTo(position),
    ),
  fastSeek: position =>
    controlJamOrListenAlone(
      () => seekTo(position),
      () => localPlayer.fastSeek(position),
    ),
  forward: seconds =>
    controlJamOrListenAlone(
      () => seekTo(localPlayer.media.currentTime + seconds),
      () => localPlayer.forward(seconds),
    ),
  rewind: seconds =>
    controlJamOrListenAlone(
      () => seekTo(localPlayer.media.currentTime - seconds),
      () => localPlayer.rewind(seconds),
    ),
}

const doNothing = () => {}

const pauseOnTheirOwn = async (pauseLocally: () => Promise<void>) => {
  listenAlone()
  await pauseLocally()
}

/**
 * Anonymous guests only listen live. Pausing or stopping makes them listen on their own, playing brings them
 * back in step with the Jam, and the other commands do nothing.
 */
export const anonymousGuestPlaybackCommands: JamPlaybackCommands = {
  play: doNothing,
  queueAndPlay: doNothing,
  pause: () => pauseOnTheirOwn(() => localPlayer.pause()),
  resume: () => jamSession.listenLive(),
  stop: () => pauseOnTheirOwn(() => localPlayer.stop()),
  playNext: doNothing,
  playPrev: doNothing,
  seekTo: doNothing,
  fastSeek: doNothing,
  forward: doNothing,
  rewind: doNothing,
}

export const jamSession = {
  async start(settings: JamSessionSettings = {}) {
    await enter(await jamApi.create(settings), { seedFromLocalQueue: true })
  },

  async join(code: string) {
    await enter(await jamApi.join(code))
  },

  async resume() {
    const session = await jamApi.fetchCurrent()

    if (session) {
      await enter(session)
    }
  },

  async leave(newHostId?: User['id']) {
    await jamApi.leave(sessionId(), newHostId)
    await this.exit()
  },

  async end() {
    await jamApi.close(sessionId())
    await this.exit()
  },

  /**
   * Bring a detached guest back in step: the Jam's queue replaces whatever they played meanwhile.
   */
  async goLive() {
    if (!jamStore.state.detached) {
      return
    }

    jamStore.state.detached = false
    await resync()
  },

  /**
   * Catch up with the Jam after falling behind, on fresh readings of its clock and state.
   */
  async syncNow() {
    await jamClock.calibrate()
    await resync()
    jamPlayer.jumpToLive()
  },

  /**
   * Stop following the Jam on this device, as when a guest tunes in to a radio station.
   */
  listenAlone() {
    listenAlone()
  },

  /**
   * What an anonymous guest's play button does: turn the radio off if it's on and catch up with the Jam,
   * or start playing if the browser held playback back until a click.
   */
  async listenLive() {
    if (isListeningToRadio()) {
      await playback('radio').stop()
      playbackManager.useQueuePlayback()
    }

    if (jamStore.state.detached) {
      await this.goLive()
      return
    }

    if (jamStore.state.needsUserGesture) {
      await jamPlayer.resumeAfterUserGesture()
    }
  },

  async updateSettings(settings: JamSessionSettings) {
    jamStore.state.session = await jamApi.update(sessionId(), settings)
  },

  async removeParticipant(participant: JamParticipant) {
    await removeFromJam(participant)

    const session = jamStore.state.session!
    session.participants = session.participants.filter(({ id }) => id !== participant.id)
  },

  /**
   * Anonymous guests only listen, so the end of a song is left to the signed-in participants to report.
   */
  reportEnded(playable: Playable) {
    if (jamStore.isAnonymousGuest) {
      return
    }

    jamApi
      .control(sessionId(), { action: 'ended', song_id: playable.id })
      .then(state => jamPlayer.applyPlayback(state))
      .catch(logger.warn)
  },

  /**
   * A detached guest's queue is their own until they sync again, so its changes stay on this device.
   */
  pushQueue(playables: Playable[]) {
    if (!jamStore.active || !jamStore.mayAct || jamStore.state.detached || jamPlayer.applyingRemoteChange) {
      return
    }

    pendingQueue = playables.map(({ id }) => id)
    pushingQueue ??= sendPendingQueue()
  },

  /**
   * An anonymous guest has no queue of their own to come back to, and no identity left once out of the Jam,
   * so they are signed out instead.
   *
   * @param restoreQueue Whether to bring back the personal queue; not when switching Jams or logging out
   */
  async exit({ restoreQueue = true } = {}) {
    if (!jamStore.active) {
      return
    }

    const isAnonymousGuest = jamStore.isAnonymousGuest

    window.clearTimeout(pollTimer)
    unwatchPageLifecycle()
    jamChannel.disconnect()
    await jamPlayer.stop()

    jamStore.reset()
    pendingQueue = null

    if (isAnonymousGuest) {
      queueStore.clearSilently()
      anonymousGuestStore.signOut()
      return
    }

    restoreQueue && (await restorePersonalQueue())
  },
}
