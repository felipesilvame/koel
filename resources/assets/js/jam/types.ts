export type JamRole = 'host' | 'guest' | 'anonymous-guest'

export interface JamParticipant {
  id: User['id']
  name: string
  avatar: string
  role: JamRole
}

export interface JamSession {
  type: 'jam-sessions'
  id: string
  code: string
  name: string
  host_id: User['id']
  allow_guest_queue: boolean
  allow_guest_control: boolean
  allow_anonymous_guests: boolean
  participants: JamParticipant[]
  created_at: string
}

export interface JamPlaybackState {
  current_song_id: Playable['id'] | null
  is_playing: boolean
  position_ms: number
  updated_at_server_ms: number
  version: number
  server_time_ms: number
}

export interface JamQueuePayload {
  version: number
  songs: Playable[]
}

export interface JamSyncPayload {
  session: JamSession
  playback: JamPlaybackState
  queue: JamQueuePayload
  server_time_ms: number
}

export type JamPlaybackAction = 'play' | 'pause' | 'resume' | 'seek' | 'next' | 'previous' | 'ended'

export interface JamPlaybackCommand {
  action: JamPlaybackAction
  song_id?: Playable['id']
  position_ms?: number
}

export interface JamSessionSettings {
  name?: string
  allow_guest_queue?: boolean
  allow_guest_control?: boolean
  allow_anonymous_guests?: boolean
}

/** Someone without an account, listening to one Jam. */
export interface AnonymousGuest {
  type: 'jam-anonymous-guests'
  id: string
  name: string
  avatar: string
  session_id: JamSession['id']
}

export interface AnonymousGuestAccess {
  token: string
  guest: AnonymousGuest
  session: JamSession
}

export interface AnonymousGuestProfile {
  guest: AnonymousGuest
  uses_radio: boolean
  uses_musicbrainz: boolean
  uses_last_fm: boolean
  uses_spotify: boolean
  supports_transcoding: boolean
}

/** What a guest typed to join last, to offer it again after they leave or reload. */
export interface AnonymousGuestJoinDetails {
  code: string
  name: string
}

/** How a participant appears in the presence channel's member list. */
export interface JamMember {
  id: User['id']
  name: string
  avatar: string
}

export type JamConnectionStatus = 'offline' | 'connecting' | 'connected'
