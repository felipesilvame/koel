import { broadcastSubscriber } from '@/services/broadcastSubscriber'
import { jamStore } from '@/jam/stores/jamStore'
import type { JamConnectionStatus, JamMember, JamPlaybackState, JamSession } from '@/jam/types'

type Echo = NonNullable<typeof broadcastSubscriber.echo>

interface ConnectionStates {
  previous: string
  current: string
}

type StateChangeListener = (states: ConnectionStates) => void

interface PusherConnection {
  state: string
  bind: (event: 'state_change', listener: StateChangeListener) => void
  unbind: (event: 'state_change', listener: StateChangeListener) => void
}

export interface JamChannelHandlers {
  onPlayback: (state: JamPlaybackState) => void
  onQueueChanged: (version: number) => void
  onSessionUpdated: (session: JamSession) => void
  onSessionClosed: () => void
  onMembers: (members: JamMember[]) => void
  onMemberJoined: (member: JamMember) => void
  onMemberLeft: (member: JamMember) => void
  onConnectionStatus: (status: JamConnectionStatus) => void
  onReconnected: () => void
}

const OFFLINE_STATES = ['unavailable', 'failed', 'disconnected']

let echo: Echo | null = null
let ownsEcho = false
let channelName: string | null = null
let connection: PusherConnection | null = null
let stateChangeListener: StateChangeListener | null = null

/** The "null" broadcaster has no connection to watch: the Jam then only syncs by polling. */
const pusherConnectionOf = (instance: Echo) => {
  const connector = instance.connector as { pusher?: { connection?: PusherConnection } } | undefined

  return connector?.pusher?.connection ?? null
}

/**
 * Koel's own connection authorizes channels for signed-in users only, so an anonymous guest gets one of
 * their own that asks the Jam instead.
 */
const resolveEcho = async () => {
  if (!jamStore.isAnonymousGuest && broadcastSubscriber.echo) {
    return { instance: broadcastSubscriber.echo, owned: false }
  }

  const authEndpoint = jamStore.isAnonymousGuest ? `${window.KOEL.base_url}api/jam/broadcasting/auth` : undefined

  return { instance: await broadcastSubscriber.newEchoInstance(authEndpoint), owned: true }
}

const toStatus = (state: string): JamConnectionStatus => {
  if (state === 'connected') {
    return 'connected'
  }

  return OFFLINE_STATES.includes(state) ? 'offline' : 'connecting'
}

const watchConnection = (handlers: JamChannelHandlers) => {
  connection = pusherConnectionOf(echo!)

  if (!connection) {
    handlers.onConnectionStatus('offline')
    return
  }

  let droppedSinceJoining = false

  stateChangeListener = ({ current }) => {
    handlers.onConnectionStatus(toStatus(current))

    if (OFFLINE_STATES.includes(current)) {
      droppedSinceJoining = true
    } else if (current === 'connected' && droppedSinceJoining) {
      droppedSinceJoining = false
      handlers.onReconnected()
    }
  }

  connection.bind('state_change', stateChangeListener)
  handlers.onConnectionStatus(toStatus(connection.state))
}

export const jamChannel = {
  async connect(sessionId: JamSession['id'], handlers: JamChannelHandlers) {
    this.disconnect()

    const { instance, owned } = await resolveEcho()

    echo = instance
    ownsEcho = owned
    channelName = `jam.${sessionId}`

    echo
      .join(channelName)
      .here((members: JamMember[]) => handlers.onMembers(members))
      .joining((member: JamMember) => handlers.onMemberJoined(member))
      .leaving((member: JamMember) => handlers.onMemberLeft(member))
      .listen('.jam.playback', (state: JamPlaybackState) => handlers.onPlayback(state))
      .listen('.jam.queue', ({ version }: { version: number }) => handlers.onQueueChanged(version))
      .listen('.jam.session', (session: JamSession) => handlers.onSessionUpdated(session))
      .listen('.jam.closed', () => handlers.onSessionClosed())

    watchConnection(handlers)
  },

  disconnect() {
    if (connection && stateChangeListener) {
      connection.unbind('state_change', stateChangeListener)
    }

    if (echo && channelName) {
      echo.leave(channelName)
    }

    if (echo && ownsEcho) {
      echo.disconnect()
    }

    echo = null
    ownsEcho = false
    connection = null
    stateChangeListener = null
    channelName = null
  },
}
