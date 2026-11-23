import type {
  AnonymousGuest,
  JamParticipant,
  JamPlaybackState,
  JamRoom,
  JamSession,
  StaticJam,
  StaticJamQuota,
} from '@/jam/types'

export const makeJamParticipant = (overrides: Partial<JamParticipant> = {}): JamParticipant => ({
  id: crypto.randomUUID(),
  name: 'Ana',
  avatar: 'https://example.com/ana.webp',
  role: 'guest',
  ...overrides,
})

export const makeJamSession = (overrides: Partial<JamSession> = {}): JamSession => ({
  type: 'jam-sessions',
  id: crypto.randomUUID(),
  code: 'ABC234',
  name: 'Friday Jam',
  host_id: crypto.randomUUID(),
  allow_guest_queue: true,
  allow_guest_control: false,
  allow_anonymous_guests: true,
  participants: [],
  static_jam: null,
  created_at: '2026-11-21T00:00:00Z',
  ...overrides,
})

export const makeJamRoom = (overrides: Partial<JamRoom> = {}): JamRoom => ({
  owner_id: crypto.randomUUID(),
  description: 'Join anytime.',
  theme: null,
  logo: null,
  ...overrides,
})

export const makeStaticJam = (overrides: Partial<StaticJam> = {}): StaticJam => ({
  type: 'static-jams',
  id: crypto.randomUUID(),
  code: 'synthwave-fm',
  name: 'Midnight Radio',
  description: 'Join anytime.',
  theme: 'violet',
  logo: null,
  og_image: null,
  is_active: true,
  settings: {
    allow_guest_queue: true,
    allow_guest_control: false,
    allow_anonymous_guests: true,
    auto_pause_when_empty: true,
  },
  owner: {
    id: crypto.randomUUID(),
    name: 'Ana',
    avatar: 'https://example.com/ana.webp',
  },
  session_id: crypto.randomUUID(),
  listeners_count: 0,
  created_at: '2026-11-22T00:00:00Z',
  ...overrides,
})

export const makeStaticJamQuota = (overrides: Partial<StaticJamQuota> = {}): StaticJamQuota => ({
  can_create_static_jams: true,
  max_static_jams: 1,
  used: 0,
  ...overrides,
})

export const makeJamPlaybackState = (overrides: Partial<JamPlaybackState> = {}): JamPlaybackState => ({
  current_song_id: null,
  is_playing: false,
  position_ms: 0,
  updated_at_server_ms: 0,
  version: 1,
  server_time_ms: 0,
  ...overrides,
})

export const makeAnonymousGuest = (overrides: Partial<AnonymousGuest> = {}): AnonymousGuest => ({
  type: 'jam-anonymous-guests',
  id: crypto.randomUUID(),
  name: 'Bea',
  avatar: 'https://example.com/bea.webp',
  session_id: crypto.randomUUID(),
  ...overrides,
})
