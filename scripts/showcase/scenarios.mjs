/**
 * What the mocked server holds in each kind of showcase session.
 */

import { library } from './library.mjs'

const uuid = index => `5c0a5e00-7000-4000-8000-${String(index).padStart(12, '0')}`

const [alex, sam, mei, dani] = library.people

const toParticipant = (person, role) => ({ id: person.id, name: person.name, avatar: person.avatar, role })

const anonymousGuest = {
  type: 'jam-anonymous-guests',
  id: uuid(50),
  name: 'Bea',
  avatar: library.avatarUrl('guest-bea'),
  session_id: uuid(1),
}

library.avatarNames.set('guest-bea', anonymousGuest.name)

const jamQueue = [
  ...library.byAlbum('Chrome Tides').slice(1),
  ...library.byAlbum('Good Trouble').slice(0, 3),
  ...library.byAlbum('Pocket Gardens').slice(0, 3),
]

const JAM_POSITION_MS = 47_000

const makeJam = (session, listensOnly = false) => ({
  session,
  listensOnly,
  playback: {
    current_song_id: library.featuredSong.id,
    is_playing: true,
    position_ms: JAM_POSITION_MS,
    version: 12,
  },
  queue: { version: 7, songs: jamQueue },
})

const fridayJam = {
  type: 'jam-sessions',
  id: uuid(1),
  code: 'K7M2QX',
  name: 'Friday Night Jam',
  host_id: alex.id,
  allow_guest_queue: true,
  allow_guest_control: false,
  allow_anonymous_guests: true,
  participants: [
    toParticipant(alex, 'host'),
    toParticipant(sam, 'guest'),
    toParticipant(mei, 'guest'),
    toParticipant(dani, 'guest'),
    { id: anonymousGuest.id, name: anonymousGuest.name, avatar: anonymousGuest.avatar, role: 'anonymous-guest' },
  ],
  static_jam: null,
  created_at: '2026-12-18T20:00:00Z',
}

const roomSettings = {
  allow_guest_queue: true,
  allow_guest_control: false,
  allow_anonymous_guests: true,
  auto_pause_when_empty: true,
}

const makeStaticJam = (index, attributes) => ({
  type: 'static-jams',
  id: uuid(100 + index),
  description: null,
  theme: null,
  logo: null,
  og_image: null,
  is_active: true,
  settings: roomSettings,
  owner: { id: alex.id, name: alex.name, avatar: alex.avatar },
  session_id: uuid(200 + index),
  listeners_count: 0,
  created_at: '2026-11-22T10:00:00Z',
  ...attributes,
})

const staticJams = [
  makeStaticJam(1, {
    code: 'midnight-radio',
    name: 'Midnight Radio',
    description: 'Synthwave after dark. Drop in whenever, add a song, stay a while.',
    theme: 'violet',
    logo: '/showcase-art/rooms/midnight-radio.svg',
    listeners_count: 5,
  }),
  makeStaticJam(2, {
    code: 'office-fm',
    name: 'Office FM',
    description: 'Whatever the team is working to today.',
    theme: 'oak',
    listeners_count: 0,
    settings: { ...roomSettings, allow_anonymous_guests: false, auto_pause_when_empty: false },
  }),
]

const midnightRadioRoom = {
  ...fridayJam,
  id: staticJams[0].session_id,
  code: staticJams[0].code,
  name: staticJams[0].name,
  static_jam: {
    owner_id: alex.id,
    description: staticJams[0].description,
    theme: staticJams[0].theme,
    logo: staticJams[0].logo,
  },
}

const personalQueue = [
  library.featuredSong,
  ...library.byAlbum('Chrome Tides').filter(song => song !== library.featuredSong),
]

export const scenarios = {
  /** A signed-in admin with a queue of their own, and two permanent Jams. */
  library: { queue: personalQueue, staticJams },

  /** The same, with the interface in Spanish. */
  spanish: { queue: personalQueue, staticJams, preferences: { locale: 'es' } },

  /** The admin hosts a Jam with three users and one guest without an account. */
  jamHost: { jam: makeJam(fridayJam), staticJams },

  /** Nobody is signed in: someone opens a permanent Jam's link. */
  visitor: {
    jam: makeJam(midnightRadioRoom),
    staticJams,
    anonymousGuest: { ...anonymousGuest, session_id: midnightRadioRoom.id },
  },
}
