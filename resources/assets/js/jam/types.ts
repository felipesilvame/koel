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
  static_jam: JamRoom | null
  created_at: string
}

/** What a static Jam adds to the session that is its room: whose it is, and how it looks. */
export interface JamRoom {
  owner_id: User['id']
  description: string | null
  theme: Theme['id'] | null
  logo: string | null
}

export interface StaticJamSettings {
  allow_guest_queue: boolean
  allow_guest_control: boolean
  allow_anonymous_guests: boolean
  auto_pause_when_empty: boolean
}

/** A permanent Jam: its link and its look outlive whoever is in its room. */
export interface StaticJam {
  type: 'static-jams'
  id: string
  code: string
  name: string
  description: string | null
  theme: Theme['id'] | null
  logo: string | null
  og_image: string | null
  is_active: boolean
  settings: StaticJamSettings
  owner: Pick<User, 'id' | 'name' | 'avatar'>
  session_id: JamSession['id']
  listeners_count: number
  created_at: string
}

export interface StaticJamFormData {
  name: string
  code: string
  description: string
  theme: Theme['id'] | null
  logo: string | null
  og_image: string | null
  settings: StaticJamSettings
}

export interface StaticJamPayload {
  name?: string
  code?: string | null
  description?: string | null
  theme?: Theme['id'] | null
  /** Left out to keep the current image, an empty string to remove it */
  logo?: string | null
  og_image?: string | null
  settings?: StaticJamSettings
  owner_id?: User['id']
  is_active?: boolean
}

export interface StaticJamQuota {
  can_create_static_jams: boolean
  /** Null means there is no limit */
  max_static_jams: number | null
  used: number
}

export type StaticJamQuotaChanges = Partial<{ can_create_static_jams: boolean; max_static_jams: number }>

/** What anyone with a room's link sees before joining it. */
export interface StaticJamPreview {
  code: string
  name: string
  description: string | null
  logo: string | null
  allow_anonymous_guests: boolean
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

export interface JamDeviceSyncPayload extends JamSyncPayload {
  /** Whether this device only listens, because the same account leads the Jam from another one */
  listens_only: boolean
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
