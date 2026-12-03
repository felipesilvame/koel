import { reactive } from 'vue'
import { userStore } from '@/stores/userStore'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import type { JamConnectionStatus, JamPlaybackState, JamSession } from '@/jam/types'

interface JamStoreState {
  session: JamSession | null
  playback: JamPlaybackState | null
  queueVersion: number
  onlineParticipantIds: User['id'][]
  connection: JamConnectionStatus
  clockOffsetMs: number
  roundTripMs: number | null
  driftMs: number | null
  needsUserGesture: boolean
  /** A guest who paused or skipped for themselves: this device plays on its own until they sync again. */
  detached: boolean
  /** The same account leads the Jam from another device, so this one only listens. */
  listensOnly: boolean
}

const initialState = (): JamStoreState => ({
  session: null,
  playback: null,
  queueVersion: -1,
  onlineParticipantIds: [],
  connection: 'offline',
  clockOffsetMs: 0,
  roundTripMs: null,
  driftMs: null,
  needsUserGesture: false,
  detached: false,
  listensOnly: false,
})

export const jamStore = {
  state: reactive<JamStoreState>(initialState()),

  get active() {
    return this.state.session !== null
  },

  get isHost() {
    return this.state.session?.host_id === userStore.current?.id
  },

  /** Whether this is the room of a static Jam, which stays open when its host leaves. */
  get isStatic() {
    return Boolean(this.state.session?.static_jam)
  },

  /** Anonymous guests only listen, whatever the host lets signed-in guests do. */
  get isAnonymousGuest() {
    return anonymousGuestStore.active
  },

  get canControl() {
    return this.mayAct && (this.isHost || Boolean(this.state.session?.allow_guest_control))
  },

  get canAddToQueue() {
    return this.mayAct && (this.canControl || Boolean(this.state.session?.allow_guest_queue))
  },

  /** Anonymous guests only listen, and so does a device whose account leads the Jam from another one. */
  get mayAct() {
    return !this.isAnonymousGuest && !this.state.listensOnly
  },

  serverNow() {
    return Date.now() + this.state.clockOffsetMs
  },

  isOnline(participantId: User['id']) {
    return this.state.onlineParticipantIds.includes(participantId)
  },

  reset() {
    Object.assign(this.state, initialState())
  },
}
