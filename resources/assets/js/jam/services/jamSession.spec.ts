import { HTTPError } from 'ky'
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { http } from '@/services/http'
import { playbackManager } from '@/services/playbackManager'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { playbackService as radioPlayer, RadioPlaybackService } from '@/services/RadioPlaybackService'
import { playableStore } from '@/stores/playableStore'
import { queueStore } from '@/stores/queueStore'
import { userStore } from '@/stores/userStore'
import {
  makeAnonymousGuest,
  makeJamParticipant,
  makeJamPlaybackState,
  makeJamRoom,
  makeJamSession,
} from '@/jam/__tests__/fixtures'
import { jamApi } from '@/jam/services/jamApi'
import { jamChannel } from '@/jam/services/jamChannel'
import type { JamChannelHandlers } from '@/jam/services/jamChannel'
import { jamClock } from '@/jam/services/jamClock'
import { jamNotifier } from '@/jam/services/jamNotifier'
import { jamPlayer } from '@/jam/services/jamPlayer'
import { anonymousGuestPlaybackCommands, jamPlaybackCommands, jamSession } from '@/jam/services/jamSession'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'
import type { JamPlaybackState, JamSession } from '@/jam/types'

describe('jamSession', () => {
  const h = createHarness({
    beforeEach: () => {
      jamStore.reset()
      playableStore.vault.clear()
      queueStore.clearSilently()
      h.createAudioPlayer()
      localPlayer.activate(document.querySelector<HTMLMediaElement>('#audio-player')!)
    },
  })

  const sessionHostedByMe = (overrides: Partial<JamSession> = {}) =>
    makeJamSession({
      host_id: userStore.current.id,
      participants: [makeJamParticipant({ id: userStore.current.id, role: 'host' })],
      ...overrides,
    })

  const sessionAsGuest = (overrides: Partial<JamSession> = {}) =>
    makeJamSession({
      participants: [makeJamParticipant({ role: 'host' }), makeJamParticipant({ id: userStore.current.id })],
      ...overrides,
    })

  const stubEntering = (session: JamSession, { listensOnly = false } = {}) => {
    h.mock(jamClock, 'calibrate')
    h.mock(jamPlayer, 'startReconciling')
    h.mock(jamPlayer, 'applyPlayback')
    h.mock(jamApi, 'sync').mockResolvedValue({
      session,
      playback: makeJamPlaybackState(),
      queue: { version: 1, songs: [] },
      server_time_ms: 0,
      listens_only: listensOnly,
    })

    return h.mock(jamChannel, 'connect')
  }

  it('lets a guest pause on their own, which stops following the Jam', async () => {
    jamStore.state.session = sessionAsGuest()
    const notifyMock = h.mock(jamNotifier, 'notify')
    const controlMock = h.mock(jamApi, 'control')
    const localPauseMock = h.mock(localPlayer, 'pause')

    await jamPlaybackCommands.pause()

    expect(localPauseMock).toHaveBeenCalled()
    expect(controlMock).not.toHaveBeenCalled()
    expect(jamStore.state.detached).toBe(true)
    expect(notifyMock).toHaveBeenCalledWith(
      'You are listening on your own. Use the Jam button in the player to sync again.',
    )
  })

  it.each<[keyof typeof jamPlaybackCommands, MethodOf<typeof localPlayer>]>([
    ['resume', 'resume'],
    ['stop', 'stop'],
    ['playNext', 'playNext'],
    ['playPrev', 'playPrev'],
  ])('detaches a guest who uses %s', async (command, localMethod) => {
    jamStore.state.session = sessionAsGuest()
    h.mock(jamNotifier, 'notify')
    const controlMock = h.mock(jamApi, 'control')
    const localMock = h.mock(localPlayer, localMethod)

    await (jamPlaybackCommands[command] as () => Promise<void>)()

    expect(localMock).toHaveBeenCalled()
    expect(controlMock).not.toHaveBeenCalled()
    expect(jamStore.state.detached).toBe(true)
  })

  it('syncs a detached guest with the Jam again', async () => {
    const session = sessionAsGuest()
    jamStore.state.session = session
    jamStore.state.detached = true
    const syncMock = h.mock(jamApi, 'sync').mockResolvedValue({
      session,
      playback: makeJamPlaybackState(),
      queue: { version: 1, songs: [] },
      server_time_ms: 0,
      listens_only: false,
    })
    const applyMock = h.mock(jamPlayer, 'applyPlayback')

    await jamSession.goLive()

    expect(jamStore.state.detached).toBe(false)
    expect(syncMock).toHaveBeenCalledWith(session.id)
    expect(applyMock).toHaveBeenCalled()
  })

  it('catches up on a fresh clock reading and Jam state', async () => {
    const session = sessionAsGuest()
    jamStore.state.session = session
    const calibrateMock = h.mock(jamClock, 'calibrate')
    const syncMock = h.mock(jamApi, 'sync').mockResolvedValue({
      session,
      playback: makeJamPlaybackState(),
      queue: { version: 1, songs: [] },
      server_time_ms: 0,
      listens_only: false,
    })
    h.mock(jamPlayer, 'applyPlayback')
    const jumpMock = h.mock(jamPlayer, 'jumpToLive')

    await jamSession.syncNow()

    expect(calibrateMock).toHaveBeenCalled()
    expect(syncMock).toHaveBeenCalledWith(session.id)
    expect(jumpMock).toHaveBeenCalled()
  })

  it('syncs a detached guest again once the host lets guests control playback', async () => {
    const session = sessionAsGuest()
    const connectMock = stubEntering(session)
    h.mock(jamApi, 'join').mockResolvedValue(session)

    await jamSession.join('ABC234')
    jamStore.state.detached = true

    const handlers: JamChannelHandlers = connectMock.mock.calls[0][1]
    handlers.onSessionUpdated({ ...session, allow_guest_control: true })
    await h.tick()

    expect(jamStore.state.detached).toBe(false)

    await jamSession.exit({ restoreQueue: false })
  })

  it("keeps a detached guest's queue changes on this device", () => {
    jamStore.state.session = sessionAsGuest()
    jamStore.state.detached = true
    const replaceMock = h.mock(jamApi, 'replaceQueue')

    jamSession.pushQueue(h.factory('song').make(2))

    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('sends what the host asks for and plays the result', async () => {
    const session = sessionHostedByMe()
    jamStore.state.session = session
    const state = makeJamPlaybackState({ version: 2 })
    const controlMock = h.mock(jamApi, 'control').mockResolvedValue(state)
    const applyMock = h.mock(jamPlayer, 'applyPlayback')

    await jamPlaybackCommands.playNext()

    expect(controlMock).toHaveBeenCalledWith(session.id, { action: 'next' })
    expect(applyMock).toHaveBeenCalledWith(state)
  })

  it('seeks right away and sends only the latest of rapid seeks', async () => {
    const session = sessionHostedByMe()
    jamStore.state.session = session
    let finishFirstSeek: (state: JamPlaybackState) => void = () => {}
    const controlMock = h
      .mock(jamApi, 'control')
      .mockReturnValueOnce(new Promise<JamPlaybackState>(resolve => (finishFirstSeek = resolve)))
      .mockResolvedValue(makeJamPlaybackState({ version: 3 }))
    h.mock(jamPlayer, 'applyPlayback')
    const localSeekMock = h.mock(localPlayer, 'seekTo')

    const seeking = Promise.all([
      jamPlaybackCommands.seekTo(1),
      jamPlaybackCommands.seekTo(2),
      jamPlaybackCommands.seekTo(3),
    ])
    finishFirstSeek(makeJamPlaybackState({ version: 2 }))
    await seeking

    expect(localSeekMock).toHaveBeenLastCalledWith(3)
    expect(controlMock.mock.calls.map(([, command]) => command.position_ms)).toEqual([1_000, 3_000])
  })

  it('leaves once the Jam can no longer be found', async () => {
    const session = sessionAsGuest()
    const connectMock = stubEntering(session)
    h.mock(jamApi, 'join').mockResolvedValue(session)
    const notifyMock = h.mock(jamNotifier, 'notify')

    await jamSession.join('ABC234')

    h.mock(jamApi, 'sync').mockRejectedValue(
      new HTTPError(new Response(null, { status: 404 }), new Request('http://test/api/jam'), {} as any),
    )
    const handlers: JamChannelHandlers = connectMock.mock.calls[0][1]
    handlers.onReconnected()
    await h.tick(3)

    expect(notifyMock).toHaveBeenCalledWith('You are no longer in the Jam.')
    expect(jamStore.active).toBe(false)
  })

  it('plays a song only on this device for a guest', async () => {
    jamStore.state.session = sessionAsGuest()
    const song = h.factory('song').make()
    h.mock(jamNotifier, 'notify')
    const controlMock = h.mock(jamApi, 'control')
    const localPlayMock = h.mock(localPlayer, 'play')

    await jamPlaybackCommands.play(song)

    expect(localPlayMock).toHaveBeenCalledWith(song, undefined)
    expect(controlMock).not.toHaveBeenCalled()
    expect(jamStore.state.detached).toBe(true)
  })

  it('replaces the queue and starts its first song when the host plays a list', async () => {
    const session = sessionHostedByMe()
    jamStore.state.session = session
    const songs = h.factory('song').make(2)
    const replaceMock = h.mock(jamApi, 'replaceQueue').mockResolvedValue({
      session,
      playback: makeJamPlaybackState(),
      queue: { version: 2, songs },
      server_time_ms: 0,
    })
    h.mock(jamPlayer, 'applyPlayback')

    await jamPlaybackCommands.queueAndPlay(songs)

    expect(replaceMock).toHaveBeenCalledWith(session.id, [songs[0].id, songs[1].id], songs[0].id)
  })

  it('resyncs when the Jam refuses a queue change', async () => {
    const session = sessionAsGuest()
    jamStore.state.session = session
    h.mock(jamApi, 'replaceQueue').mockRejectedValue(new Error('Forbidden'))
    const syncMock = h.mock(jamApi, 'sync').mockResolvedValue({
      session,
      playback: makeJamPlaybackState(),
      queue: { version: 1, songs: [] },
      server_time_ms: 0,
      listens_only: false,
    })
    const notifyMock = h.mock(jamNotifier, 'notify')
    h.mock(jamPlayer, 'applyPlayback')

    jamSession.pushQueue(h.factory('song').make(2))

    await h.tick(3)

    expect(notifyMock).toHaveBeenCalled()
    expect(syncMock).toHaveBeenCalledWith(session.id)
  })

  it('joins a Jam and follows it', async () => {
    const session = sessionAsGuest()
    const connectMock = stubEntering(session)
    h.mock(jamApi, 'join').mockResolvedValue(session)

    await jamSession.join('ABC234')

    expect(jamStore.state.session).toEqual(session)
    expect(connectMock).toHaveBeenCalledWith(session.id, expect.anything())
    expect(jamPlayer.startReconciling).toHaveBeenCalled()

    await jamSession.exit({ restoreQueue: false })
  })

  it('carries on with what the host was playing when starting a Jam', async () => {
    const session = sessionHostedByMe()
    stubEntering(session)
    h.mock(jamApi, 'create').mockResolvedValue(session)
    const replaceMock = h.mock(jamApi, 'replaceQueue')
    const controlMock = h.mock(jamApi, 'control')

    const songs = playableStore.syncWithVault(h.factory('song').make(2))
    queueStore.replacePlayables(songs)
    songs[1].playback_state = 'Playing'

    await jamSession.start()

    expect(replaceMock).toHaveBeenCalledWith(session.id, [songs[0].id, songs[1].id])
    expect(controlMock).toHaveBeenCalledWith(session.id, { action: 'play', song_id: songs[1].id, position_ms: 0 })

    await jamSession.exit({ restoreQueue: false })
  })

  it('only listens, once, when the account leads the Jam from another device', async () => {
    const session = sessionHostedByMe()
    stubEntering(session, { listensOnly: true })
    h.mock(jamApi, 'join').mockResolvedValue(session)
    h.mock(jamPlayer, 'jumpToLive')
    const notifyMock = h.mock(jamNotifier, 'notify')
    const controlMock = h.mock(jamApi, 'control')

    await jamSession.join('ABC234')
    await jamSession.syncNow()

    expect(notifyMock).toHaveBeenCalledExactlyOnceWith(
      'Your account is already in this Jam on another device, which leads it. This one only listens.',
    )

    await jamPlaybackCommands.playNext()

    expect(controlMock).not.toHaveBeenCalled()

    await jamSession.exit({ restoreQueue: false })
  })

  it('keeps queue changes on a device that only listens', () => {
    jamStore.state.session = sessionHostedByMe()
    jamStore.state.listensOnly = true
    const replaceMock = h.mock(jamApi, 'replaceQueue')

    jamSession.pushQueue(h.factory('song').make(2))

    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('leaves when the host removes the user', async () => {
    const session = sessionAsGuest()
    const connectMock = stubEntering(session)
    h.mock(jamApi, 'join').mockResolvedValue(session)
    const notifyMock = h.mock(jamNotifier, 'notify')

    await jamSession.join('ABC234')

    const handlers: JamChannelHandlers = connectMock.mock.calls[0][1]
    handlers.onSessionUpdated({ ...session, participants: session.participants.filter(({ role }) => role === 'host') })
    await h.tick()

    expect(notifyMock).toHaveBeenCalledWith('You are no longer in the Jam.')
    expect(jamStore.active).toBe(false)
  })

  it('leaves the Jam when the page closes', async () => {
    const session = sessionAsGuest()
    stubEntering(session)
    h.mock(jamApi, 'join').mockResolvedValue(session)
    const leaveMock = h.mock(jamApi, 'leaveOnPageClose').mockResolvedValue(new Response(null, { status: 204 }))

    await jamSession.join('ABC234')
    window.dispatchEvent(new Event('pagehide'))

    expect(leaveMock).toHaveBeenCalledWith(session.id)

    await jamSession.exit({ restoreQueue: false })
  })

  it('stops leaving with the page once out of the Jam', async () => {
    const session = sessionAsGuest()
    stubEntering(session)
    h.mock(jamApi, 'join').mockResolvedValue(session)
    const leaveMock = h.mock(jamApi, 'leaveOnPageClose')

    await jamSession.join('ABC234')
    await jamSession.exit({ restoreQueue: false })
    window.dispatchEvent(new Event('pagehide'))

    expect(leaveMock).not.toHaveBeenCalled()
  })

  it.each([
    [true, 'the host', sessionHostedByMe, false],
    [false, 'a guest', sessionAsGuest, false],
    [false, 'the host of a static Jam', () => sessionHostedByMe({ static_jam: makeJamRoom() }), false],
    [false, 'the host on a device that only listens', sessionHostedByMe, true],
  ])('asks before closing the page: %s for %s', async (asks, _who, makeSession, listensOnly) => {
    const session = makeSession()
    stubEntering(session, { listensOnly })
    h.mock(jamApi, 'join').mockResolvedValue(session)

    await jamSession.join('ABC234')

    const closing = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(closing)

    expect(closing.defaultPrevented).toBe(asks)

    await jamSession.exit({ restoreQueue: false })
  })

  it('finds out it left the Jam when the browser brings the page back from its cache', async () => {
    const session = sessionAsGuest()
    stubEntering(session)
    h.mock(jamApi, 'join').mockResolvedValue(session)

    await jamSession.join('ABC234')

    const syncMock = h
      .mock(jamApi, 'sync')
      .mockRejectedValue(
        new HTTPError(new Response(null, { status: 403 }), new Request('http://test/api/jam'), {} as any),
      )
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
    await h.tick(3)

    expect(syncMock).toHaveBeenCalledWith(session.id)
    expect(jamStore.active).toBe(false)
  })

  it('brings the personal queue back after leaving', async () => {
    jamStore.state.session = sessionAsGuest()
    const savedSongs = h.factory('song').make(2)
    const leaveMock = h.mock(jamApi, 'leave')
    h.mock(http, 'get').mockResolvedValue({
      type: 'queue-states',
      songs: savedSongs,
      current_song: null,
      playback_position: 0,
    })

    await jamSession.leave()

    expect(leaveMock).toHaveBeenCalled()
    expect(jamStore.active).toBe(false)
    expect(queueStore.all.map(({ id }) => id)).toEqual(savedSongs.map(({ id }) => id))
  })
  it('removes an anonymous guest through their own endpoint', async () => {
    const anonymousGuest = makeJamParticipant({ role: 'anonymous-guest' })
    jamStore.state.session = sessionHostedByMe({ participants: [anonymousGuest] })
    const removeGuestMock = h.mock(jamApi, 'removeAnonymousGuest')
    const removeParticipantMock = h.mock(jamApi, 'removeParticipant')

    await jamSession.removeParticipant(anonymousGuest)

    expect(removeGuestMock).toHaveBeenCalledWith(jamStore.state.session!.id, anonymousGuest.id)
    expect(removeParticipantMock).not.toHaveBeenCalled()
    expect(jamStore.state.session!.participants).toEqual([])
  })

  describe('as an anonymous guest', () => {
    const sessionAsAnonymousGuest = (overrides: Partial<JamSession> = {}) =>
      makeJamSession({
        allow_guest_control: true,
        participants: [
          makeJamParticipant({ role: 'host' }),
          makeJamParticipant({ id: userStore.current.id, role: 'anonymous-guest' }),
        ],
        ...overrides,
      })

    const syncedPayload = (session: JamSession) => ({
      session,
      playback: makeJamPlaybackState(),
      queue: { version: 1, songs: [] },
      server_time_ms: 0,
      listens_only: false,
    })

    beforeEach(() => {
      anonymousGuestStore.state.guest = makeAnonymousGuest({ id: userStore.current.id })
    })

    afterEach(() => {
      anonymousGuestStore.state.guest = null
    })

    it('pauses on their own, even when guests may control playback', async () => {
      jamStore.state.session = sessionAsAnonymousGuest()
      const notifyMock = h.mock(jamNotifier, 'notify')
      const controlMock = h.mock(jamApi, 'control')
      const localPauseMock = h.mock(localPlayer, 'pause')

      await anonymousGuestPlaybackCommands.pause()

      expect(localPauseMock).toHaveBeenCalled()
      expect(controlMock).not.toHaveBeenCalled()
      expect(jamStore.state.detached).toBe(true)
      expect(notifyMock).toHaveBeenCalledWith('You are listening on your own. Press play to sync with the Jam again.')
    })

    it.each<[keyof typeof anonymousGuestPlaybackCommands, MethodOf<typeof localPlayer>]>([
      ['playNext', 'playNext'],
      ['playPrev', 'playPrev'],
      ['seekTo', 'seekTo'],
      ['queueAndPlay', 'queueAndPlay'],
    ])('does nothing on %s', async (command, localMethod) => {
      jamStore.state.session = sessionAsAnonymousGuest()
      const controlMock = h.mock(jamApi, 'control')
      const localMock = h.mock(localPlayer, localMethod)

      await (anonymousGuestPlaybackCommands[command] as () => Promise<void> | void)()

      expect(localMock).not.toHaveBeenCalled()
      expect(controlMock).not.toHaveBeenCalled()
      expect(jamStore.state.detached).toBe(false)
    })

    it('catches up with the Jam on play', async () => {
      const session = sessionAsAnonymousGuest()
      jamStore.state.session = session
      jamStore.state.detached = true
      const syncMock = h.mock(jamApi, 'sync').mockResolvedValue(syncedPayload(session))
      h.mock(jamPlayer, 'applyPlayback')
      const localResumeMock = h.mock(localPlayer, 'resume')

      await anonymousGuestPlaybackCommands.resume()

      expect(jamStore.state.detached).toBe(false)
      expect(syncMock).toHaveBeenCalledWith(session.id)
      expect(localResumeMock).not.toHaveBeenCalled()
    })

    it('turns the radio off to listen to the Jam live', async () => {
      const session = sessionAsAnonymousGuest()
      jamStore.state.session = session
      jamStore.state.detached = true
      playbackManager.useRadioPlayback()
      const radioStopMock = h.mock(radioPlayer, 'stop')
      h.mock(jamApi, 'sync').mockResolvedValue(syncedPayload(session))
      h.mock(jamPlayer, 'applyPlayback')

      await jamSession.listenLive()

      expect(radioStopMock).toHaveBeenCalled()
      expect(playbackManager.currentService).not.toBeInstanceOf(RadioPlaybackService)
      expect(jamStore.state.detached).toBe(false)
    })

    it('starts playing on play when the browser held playback back', async () => {
      jamStore.state.session = sessionAsAnonymousGuest()
      jamStore.state.needsUserGesture = true
      const resumeMock = h.mock(jamPlayer, 'resumeAfterUserGesture')

      await jamSession.listenLive()

      expect(resumeMock).toHaveBeenCalled()
    })

    it('leaves the end of a song for signed-in participants to report', () => {
      jamStore.state.session = sessionAsAnonymousGuest()
      const controlMock = h.mock(jamApi, 'control')

      jamSession.reportEnded(h.factory('song').make())

      expect(controlMock).not.toHaveBeenCalled()
    })

    it('never sends queue changes', () => {
      jamStore.state.session = sessionAsAnonymousGuest({ allow_guest_queue: true })
      const replaceMock = h.mock(jamApi, 'replaceQueue')

      jamSession.pushQueue(h.factory('song').make(2))

      expect(replaceMock).not.toHaveBeenCalled()
    })

    it('signs out on leaving rather than bringing a personal queue back', async () => {
      jamStore.state.session = sessionAsAnonymousGuest()
      queueStore.state.playables = h.factory('song').make(2)
      h.mock(jamApi, 'leave')
      const getMock = h.mock(http, 'get')

      await jamSession.leave()

      expect(getMock).not.toHaveBeenCalled()
      expect(queueStore.all).toEqual([])
      expect(anonymousGuestStore.active).toBe(false)
    })

    it('signs out as the page closes, after leaving the Jam', async () => {
      const session = sessionAsAnonymousGuest()
      stubEntering(session)
      h.mock(jamApi, 'fetchCurrent').mockResolvedValue(session)
      const leaveMock = h.mock(jamApi, 'leaveOnPageClose').mockResolvedValue(new Response(null, { status: 204 }))

      await jamSession.resume()
      window.dispatchEvent(new Event('pagehide'))

      expect(leaveMock).toHaveBeenCalledWith(session.id)
      expect(anonymousGuestStore.active).toBe(false)

      await jamSession.exit({ restoreQueue: false })
    })
  })
})
