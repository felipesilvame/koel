/**
 * Answers Koel's API from the made-up library, so the real frontend runs without a server or a database.
 */

import { renderWaveform } from './audio.mjs'
import { library } from './library.mjs'

const PREFERENCES = {
  volume: 7,
  show_now_playing_notification: false,
  repeat_mode: 'NO_REPEAT',
  confirm_before_closing: false,
  continuous_playback: false,
  equalizer: { name: 'Default', preamp: 0, gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  current_equalizer_preset: { id: null, name: 'Default', preamp: 0, gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  equalizer_presets: [],
  crossfade_duration: 0,
  music_playback_speed: 1,
  podcast_playback_speed: 1,
  normalize_volume: false,
  show_waveform: true,
  artists_view_mode: 'grid',
  albums_view_mode: 'grid',
  radio_stations_view_mode: 'grid',
  albums_sort_field: 'name',
  albums_sort_order: 'asc',
  albums_favorites_only: false,
  artists_sort_field: 'name',
  artists_sort_order: 'asc',
  artists_favorites_only: false,
  genres_sort_field: 'name',
  genres_sort_order: 'asc',
  podcasts_sort_order: 'asc',
  podcasts_sort_field: 'title',
  podcasts_favorites_only: false,
  radio_stations_sort_field: 'name',
  radio_stations_sort_order: 'asc',
  radio_stations_favorites_only: false,
  transcode_on_mobile: false,
  transcode_quality: 128,
  stream_lossless_when_supported: true,
  support_bar_no_bugging: true,
  show_album_art_overlay: false,
  artist_albums_newest_first: true,
  lyrics_zoom_level: 1,
  theme: 'classic',
  visualizer: 'default',
  active_extra_panel_tab: null,
  make_uploads_public: false,
  detect_duplicate_uploads: true,
  include_public_media: true,
  home_blocks_order: [],
}

const ADMIN_ABILITIES = ['manage settings', 'manage users', 'manage songs', 'manage podcasts', 'manage radio stations']

const json = (body, status = 200) => ({ status, body })
const noContent = () => ({ status: 204, body: null })
const paginate = data => ({ data, meta: { path: '', per_page: data.length, next_cursor: null, prev_cursor: null } })

const sortedBy = (items, field, order = 'asc') => {
  const direction = order === 'desc' ? -1 : 1

  return [...items].sort((first, second) => {
    const [left, right] = [first[field] ?? '', second[field] ?? '']

    return (typeof left === 'number' ? left - right : String(left).localeCompare(String(right))) * direction
  })
}

const top = (items, field, count) => sortedBy(items, field, 'desc').slice(0, count)

const playCountOf = predicate => library.songs.filter(predicate).reduce((total, song) => total + song.play_count, 0)

const audioFeaturesOf = songId => ({
  type: 'song-audio-features',
  song_id: songId,
  analysis_status: 'completed',
  audio_features: library.audioFeaturesBySongId.get(songId) ?? null,
})

const withAudioFeatures = song => ({
  ...song,
  audio_features: library.audioFeaturesBySongId.get(song.id),
  analysis_status: 'completed',
})

const search = keywords => {
  const needle = keywords.toLowerCase()
  const matches = item => (item.name ?? item.title).toLowerCase().includes(needle)

  return {
    songs: library.songs.filter(matches).slice(0, 6),
    artists: library.artists.filter(matches).slice(0, 6),
    albums: library.albums.filter(matches).slice(0, 6),
    podcasts: [],
    radio_stations: library.radioStations.filter(matches),
  }
}

const HOUR_MS = 3_600_000
const HOURS_IN_30_DAYS = 30 * 24

/** Thirty days of listening, busiest in the evenings and at weekends. */
const hourlyListening = () => {
  const latestHour = Math.floor(Date.now() / HOUR_MS) * HOUR_MS

  return Array.from({ length: HOURS_IN_30_DAYS }, (_, hoursAgo) => {
    const hour = new Date(latestHour - hoursAgo * HOUR_MS)
    const eveningPeak = Math.max(0, Math.sin(((hour.getUTCHours() - 7) / 17) * Math.PI)) ** 2
    const weekendBoost = [0, 6].includes(hour.getUTCDay()) ? 1.6 : 1
    const plays = Math.round(4 * eveningPeak * weekendBoost * (0.6 + ((hoursAgo * 7919) % 10) / 12))

    return { hour: hour.toISOString().replace('.000Z', 'Z'), plays, listening_time: plays * 200 }
  })
    .filter(({ plays }) => plays > 0)
    .reverse()
}

const listeningStatistics = () => {
  const topSongs = top(library.songs, 'play_count', 10)

  return {
    summary: { plays: 1284, listening_time: 286_400, song_count: 96, artist_count: 10 },
    previous_summary: { plays: 1102, listening_time: 241_900, song_count: 81, artist_count: 9 },
    top_songs: topSongs.map(song => ({ plays: song.play_count, song })),
    top_artists: library.artists
      .map(artist => ({
        listening_time: playCountOf(song => song.artist_id === artist.id) * 190,
        artist,
        album_cover: artist.album_cover,
      }))
      .sort((first, second) => second.listening_time - first.listening_time)
      .slice(0, 8),
    top_albums: library.albums
      .map(album => ({ listening_time: playCountOf(song => song.album_id === album.id) * 190, album }))
      .sort((first, second) => second.listening_time - first.listening_time)
      .slice(0, 8),
    top_genres: library.genres
      .map(genre => ({
        listening_time: playCountOf(song => song.genre === genre.name) * 190,
        id: genre.id,
        name: genre.name,
      }))
      .sort((first, second) => second.listening_time - first.listening_time),
    hourly_listening: hourlyListening(),
    discoveries: { song_count: 23, artist_count: 3 },
    streak: { current_days: 12, longest_days: 31 },
  }
}

const libraryStatistics = () => [
  { key: 'songs', label: 'Songs', value: library.songs.length, unit: 'count', used: null, limit: null },
  { key: 'albums', label: 'Albums', value: library.albums.length, unit: 'count', used: null, limit: null },
  { key: 'artists', label: 'Artists', value: library.artists.length, unit: 'count', used: null, limit: null },
  { key: 'storage', label: 'Storage', value: 3_420_000_000, unit: 'bytes', used: null, limit: null },
]

/**
 * @param scenario What this browser session should find on the server:
 *   - `queue`: the songs of the user's saved queue, the first of them current
 *   - `jam`: the Jam the user is in, as `{ session, playback, queue, listensOnly }`
 *   - `anonymousGuest`: who joins that Jam without an account
 *   - `staticJams`: the user's permanent Jams
 *   - `preferences`: overrides of the user's preferences
 */
export const createMockApi = (scenario = {}) => {
  const unhandled = []
  const currentUser = library.currentUser
  const jam = scenario.jam ?? null
  const staticJams = scenario.staticJams ?? []

  const savedQueue = scenario.queue ?? []

  const initialData = () => ({
    allows_download: true,
    allows_embedding: false,
    assignable_roles: [
      { id: 'admin', label: 'Admin', description: 'Manages everything.' },
      { id: 'manager', label: 'Manager', description: 'Manages the library.' },
      { id: 'user', label: 'User', description: 'Listens, and keeps playlists.' },
    ],
    cdn_url: '/',
    current_user: {
      ...currentUser,
      preferences: { ...PREFERENCES, ...scenario.preferences },
      abilities: ADMIN_ABILITIES,
      subsonic_api_key: null,
      two_factor: false,
    },
    current_version: 'v10.0.0',
    latest_version: 'v10.0.0',
    koel_plus: { active: false, short_key: null, customer_name: null, customer_email: null },
    lyrics_services: [],
    media_path_set: true,
    playlists: library.playlists,
    playlist_folders: library.playlistFolders,
    settings: { media_path: '/srv/music' },
    uses_musicbrainz: false,
    uses_i_tunes: false,
    uses_last_fm: false,
    uses_spotify: false,
    uses_ticketmaster: false,
    uses_media_browser: false,
    uses_podcasts: false,
    uses_radio: true,
    uses_ai: false,
    uses_audio_features: true,
    uses_you_tube: false,
    users: library.people,
    storage_driver: 'local',
    supports_presigned_uploads: false,
    song_count: library.songs.length,
    song_length: library.songs.reduce((total, song) => total + song.length, 0),
    queue_state: {
      type: 'queue-states',
      songs: savedQueue,
      current_song: savedQueue[0] ?? null,
      playback_position: 0,
    },
    supports_batch_downloading: false,
    supports_transcoding: false,
    dir_separator: '/',
    current_theme: null,
  })

  const jamPlayback = () => ({ ...jam.playback, updated_at_server_ms: Date.now(), server_time_ms: Date.now() })

  const jamSync = () => ({
    session: jam.session,
    playback: jamPlayback(),
    queue: jam.queue,
    server_time_ms: Date.now(),
    listens_only: jam.listensOnly ?? false,
  })

  const jamRoutes = [
    ['GET', /^jam\/clock$/, () => json({ server_time_ms: Date.now() })],
    ['GET', /^jam\/current$/, () => json(jam?.session ?? '')],
    ['POST', /^jam$/, () => json(jam.session)],
    ['POST', /^jam\/join$/, () => json(jam.session)],
    ['GET', /^jam\/[0-9a-f-]{36}\/sync$/, () => json(jamSync())],
    ['GET', /^jam\/[0-9a-f-]{36}\/queue$/, () => json(jam.queue)],
    ['PUT', /^jam\/[0-9a-f-]{36}\/queue$/, () => json(jamSync())],
    ['POST', /^jam\/[0-9a-f-]{36}\/playback$/, () => json(jamPlayback())],
    ['PATCH', /^jam\/[0-9a-f-]{36}$/, () => json(jam.session)],
    [
      'POST',
      /^jam\/guests$/,
      () => json({ token: 'showcase-guest-token', guest: scenario.anonymousGuest, session: jam.session }),
    ],
    [
      'GET',
      /^jam\/guests\/me$/,
      () =>
        json({
          guest: scenario.anonymousGuest,
          uses_radio: true,
          uses_musicbrainz: false,
          uses_last_fm: false,
          uses_spotify: false,
          supports_transcoding: false,
        }),
    ],
    [
      'GET',
      /^jam\/static$/,
      () =>
        json({
          quota: { can_create_static_jams: true, max_static_jams: 3, used: staticJams.length },
          static_jams: staticJams,
        }),
    ],
    ['GET', /^jam\/admin\/static$/, () => json(staticJams)],
    [
      'GET',
      /^jam\/admin\/users\/[^/]+\/static-quota$/,
      () => json({ can_create_static_jams: true, max_static_jams: 3, used: 1 }),
    ],
    [
      'GET',
      /^jam\/static\/([a-z0-9-]+)\/preview$/,
      code => {
        const staticJam = staticJams.find(candidate => candidate.code === code)

        return staticJam
          ? json({
              code,
              name: staticJam.name,
              description: staticJam.description,
              logo: staticJam.logo,
              allow_anonymous_guests: staticJam.settings.allow_anonymous_guests,
            })
          : json({ message: 'Not found' }, 404)
      },
    ],
    ['GET', /^jam\/static\/([a-z0-9-]+)$/, code => json(staticJams.find(candidate => candidate.code === code))],
  ]

  const libraryRoutes = [
    ['GET', /^data$/, () => json(initialData())],
    ['GET', /^ping$/, noContent],
    ['GET', /^me$/, () => json(initialData().current_user)],
    [
      'GET',
      /^overview$/,
      () =>
        json({
          most_played_songs: top(library.songs, 'play_count', 6),
          most_played_albums: library.albums.slice(2, 8),
          most_played_artists: library.artists.slice(0, 6),
          random_albums: library.albums.slice(9, 15),
          random_artists: library.artists.slice(4, 10),
          recently_added_albums: top(library.albums, 'created_at', 6),
          recently_added_artists: top(library.artists, 'created_at', 6),
          recently_added_songs: top(library.songs, 'created_at', 6),
          recently_played_songs: [library.featuredSong, ...library.byAlbum('Pocket Gardens').slice(0, 5)],
          least_played_songs: sortedBy(library.songs, 'play_count').slice(0, 6),
          random_songs: library.byAlbum('Good Trouble'),
          similar_songs: library.byAlbum('Midnight Ferry'),
        }),
    ],
    [
      'GET',
      /^songs$/,
      (_match, query) =>
        json(paginate(sortedBy(library.songs, query.get('sort') ?? 'title', query.get('order') ?? 'asc'))),
    ],
    ['GET', /^songs\/favorite$/, () => json(library.songs.filter(song => song.favorite))],
    ['GET', /^songs\/recently-played$/, () => json(top(library.songs, 'play_count', 24))],
    [
      'POST',
      /^songs\/by-ids$/,
      (_match, _query, body) => json(library.songs.filter(song => body?.ids?.includes(song.id))),
    ],
    ['GET', /^songs\/([0-9a-f-]{36})\/play-url$/, songId => json({ url: `/showcase-audio/${songId}.wav` })],
    ['GET', /^songs\/([0-9a-f-]{36})\/waveform$/, songId => json({ waveform: renderWaveform(songId) })],
    ['GET', /^songs\/([0-9a-f-]{36})\/audio-features$/, songId => json(audioFeaturesOf(songId))],
    [
      'GET',
      /^songs\/([0-9a-f-]{36})$/,
      songId => json(withAudioFeatures(library.songs.find(song => song.id === songId))),
    ],
    [
      'GET',
      /^albums$/,
      (_match, query) =>
        json(paginate(sortedBy(library.albums, query.get('sort') ?? 'name', query.get('order') ?? 'asc'))),
    ],
    ['GET', /^albums\/random$/, () => json(library.albums.slice(0, 6))],
    ['GET', /^albums\/([0-9A-Z]{26})$/, albumId => json(library.albums.find(album => album.id === albumId))],
    [
      'GET',
      /^albums\/([0-9A-Z]{26})\/songs$/,
      albumId => json(library.songs.filter(song => song.album_id === albumId)),
    ],
    [
      'GET',
      /^albums\/([0-9A-Z]{26})\/thumbnail$/,
      albumId => json({ thumbnailUrl: library.coverUrl('albums', albumId) }),
    ],
    [
      'GET',
      /^albums\/([0-9A-Z]{26})\/thumbnail$/,
      albumId => json({ thumbnailUrl: library.coverUrl('albums', albumId) }),
    ],
    ['GET', /^albums\/([0-9A-Z]{26})\/information$/, () => json(null)],
    [
      'GET',
      /^artists$/,
      (_match, query) =>
        json(paginate(sortedBy(library.artists, query.get('sort') ?? 'name', query.get('order') ?? 'asc'))),
    ],
    ['GET', /^artists\/random$/, () => json(library.artists.slice(0, 6))],
    ['GET', /^artists\/([0-9A-Z]{26})$/, artistId => json(library.artists.find(artist => artist.id === artistId))],
    [
      'GET',
      /^artists\/([0-9A-Z]{26})\/albums$/,
      artistId => json(library.albums.filter(album => album.artist_id === artistId)),
    ],
    [
      'GET',
      /^artists\/([0-9A-Z]{26})\/songs$/,
      artistId => json(library.songs.filter(song => song.artist_id === artistId)),
    ],
    [
      'GET',
      /^artists\/([0-9A-Z]{26})\/information$/,
      artistId => {
        const bio = library.artistBiosById.get(artistId)

        return json({ image: null, bio: { summary: bio, full: bio }, url: null })
      },
    ],
    ['GET', /^artists\/([0-9A-Z]{26})\/events$/, () => json({ events: [], nearby: [] })],
    ['GET', /^playlists\/([0-9a-f-]{36})\/songs$/, playlistId => json(library.playlistSongs.get(playlistId) ?? [])],
    ['GET', /^playlists\/([0-9a-f-]{36})\/collaborators$/, () => json([])],
    ['GET', /^playlist-folders$/, () => json(library.playlistFolders)],
    ['GET', /^genres$/, () => json(library.genres)],
    ['GET', /^genres\/([a-z-]+)$/, genreId => json(library.genres.find(genre => genre.id === genreId))],
    [
      'GET',
      /^genres\/([a-z-]+)\/songs$/,
      genreId =>
        json(
          paginate(
            library.songs.filter(song => song.genre === library.genres.find(genre => genre.id === genreId)?.name),
          ),
        ),
    ],
    ['GET', /^radio\/stations$/, () => json(library.radioStations)],
    ['GET', /^queue\/state$/, () => json(initialData().queue_state)],
    ['GET', /^queue\/fetch$/, (_match, query) => json(library.songs.slice(0, Number(query.get('limit') ?? 6)))],
    ['GET', /^search$/, (_match, query) => json(search(query.get('q') ?? ''))],
    ['GET', /^search\/songs$/, (_match, query) => json(search(query.get('q') ?? '').songs)],
    ['GET', /^users$/, () => json(library.people)],
    ['GET', /^themes$/, () => json([])],
    ['GET', /^me\/library-statistics$/, () => json(libraryStatistics())],
    ['GET', /^me\/listening-statistics$/, () => json(listeningStatistics())],
    [
      'POST',
      /^interaction\/play$/,
      () => json({ type: 'interactions', id: 1, song_id: library.featuredSong.id, play_count: 1 }),
    ],
    [
      'POST',
      /^broadcasting\/auth$/,
      () =>
        json({
          auth: 'showcase:signature',
          channel_data: JSON.stringify({
            user_id: currentUser.id,
            user_info: { id: currentUser.id, name: currentUser.name, avatar: currentUser.avatar },
          }),
        }),
    ],
  ]

  const routes = [...jamRoutes, ...libraryRoutes]

  /** Anonymous guests ask the Jam for what users ask Koel for, at the same path under `jam/{session}/`. */
  const unscopeFromJam = path => {
    const scoped = path.match(/^jam\/[0-9a-f-]{36}\/((?:songs|artists|albums|radio)\/.+)$/)

    return scoped ? scoped[1] : path
  }

  return {
    unhandled,

    handle(method, url, body) {
      const path = unscopeFromJam(
        url.pathname.replace(/^\/api\//, '').replace(/^jam\/broadcasting\/auth$/, 'broadcasting/auth'),
      )

      for (const [routeMethod, pattern, respond] of routes) {
        const match = method === routeMethod && path.match(pattern)

        if (match) {
          return respond(match[1], url.searchParams, body)
        }
      }

      if (method === 'GET') {
        unhandled.push(`${method} ${path}`)

        return json({ message: 'Not mocked' }, 404)
      }

      return json({})
    },
  }
}
