/**
 * The made-up library behind the showcase: every artist, album, song, playlist and person here is invented.
 */

const pad = (value, length) => String(value).padStart(length, '0')

const ulid = (prefix, index) => `01SHOWCASE${prefix}${pad(index, 10)}`
const uuid = (group, index) => `5c0a5e00-${pad(group, 4)}-4000-8000-${pad(index, 12)}`

/** A small deterministic generator, so every run draws the same play counts and metrics. */
const makeRandom = seed => {
  let state = seed

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296

    return state / 4294967296
  }
}

const random = makeRandom(20261218)
const randomBetween = (min, max) => min + random() * (max - min)
const randomInt = (min, max) => Math.round(randomBetween(min, max))

const OWNER_ID = uuid(8000, 1)

const coverUrl = (kind, id) => `/showcase-art/${kind}/${id}.svg`

const ARTISTS = [
  {
    name: 'Luna Verano',
    genre: 'Indie Pop',
    mood: { energy: 0.62, valence: 0.74, acousticness: 0.31 },
    bio: 'Luna Verano writes bright, bittersweet pop in a spare room that faces the sea.',
    albums: [
      {
        name: 'Postales del Verano',
        year: 2024,
        tracks: ['Marea Alta', 'Postales', 'Bicicleta Azul', 'Sal en la Piel', 'Domingo Lento', 'Faro', 'Agua Tibia'],
      },
      {
        name: 'Casa de Papel Maché',
        year: 2021,
        tracks: ['Tijeras', 'Pegamento', 'Colores Primarios', 'Recortes', 'Ventana Abierta', 'Confeti'],
      },
    ],
  },
  {
    name: 'The Paper Lanterns',
    genre: 'Indie Rock',
    mood: { energy: 0.78, valence: 0.55, acousticness: 0.12 },
    bio: 'Four friends, two guitars and a van that has seen better days.',
    albums: [
      {
        name: 'Night Bus Home',
        year: 2023,
        tracks: [
          'Last Stop',
          'Window Seat',
          'Orange Streetlights',
          'Exact Change',
          'Sleeping Suburbs',
          'Night Bus Home',
        ],
      },
      {
        name: 'Small Hours',
        year: 2019,
        tracks: ['Kettle On', 'Three A.M. Radio', 'Borrowed Coat', 'Small Hours', 'Fire Escape', 'Morning, Nearly'],
      },
    ],
  },
  {
    name: 'Neon Harbour',
    genre: 'Synthwave',
    mood: { energy: 0.81, valence: 0.48, acousticness: 0.04 },
    bio: 'Analog synths, drum machines and a fondness for empty motorways after midnight.',
    albums: [
      {
        name: 'Chrome Tides',
        year: 2025,
        tracks: ['Dockside', 'Chrome Tides', 'Signal Flare', 'Harbour Lights', 'Overpass', 'Tape Rewind', 'Afterglow'],
      },
      {
        name: 'Midnight Ferry',
        year: 2022,
        tracks: ['Boarding', 'Midnight Ferry', 'Engine Room', 'Open Water', 'Far Shore', 'Arrival'],
      },
    ],
  },
  {
    name: 'Río Abajo',
    genre: 'Folk',
    mood: { energy: 0.38, valence: 0.6, acousticness: 0.88 },
    bio: 'Songs carried downstream: charango, guitar and three voices.',
    albums: [
      {
        name: 'Cauce',
        year: 2020,
        tracks: ['Deshielo', 'Piedra Lisa', 'Cauce', 'Puente Colgante', 'Sauce', 'Remanso', 'Desembocadura'],
      },
      {
        name: 'Tierra Mojada',
        year: 2017,
        tracks: ['Primera Lluvia', 'Barro', 'Semilla', 'Tierra Mojada', 'Huella', 'Cosecha'],
      },
    ],
  },
  {
    name: 'Okapi Sound System',
    genre: 'Funk',
    mood: { energy: 0.86, valence: 0.83, acousticness: 0.18 },
    bio: 'A nine-piece band that treats every stage like a block party.',
    albums: [
      {
        name: 'Good Trouble',
        year: 2023,
        tracks: ['Step Outside', 'Good Trouble', 'Double Dutch', 'Hot Pavement', 'Corner Store', 'Brass Tacks'],
      },
      {
        name: 'Street Parade',
        year: 2018,
        tracks: ['Warm Up', 'Street Parade', 'Second Line', 'Hand Clap Theory', 'Sunday Best', 'Encore'],
      },
    ],
  },
  {
    name: 'Glasshouse Quartet',
    genre: 'Jazz',
    mood: { energy: 0.34, valence: 0.46, acousticness: 0.82 },
    bio: 'Piano, double bass, drums and tenor sax, recorded live in one room.',
    albums: [
      {
        name: 'Greenhouse Sessions',
        year: 2022,
        tracks: ['Condensation', 'Fern', 'Slow Bloom', 'Glass Roof', 'Watering Can', 'Late Light'],
      },
      {
        name: 'Blue Hour',
        year: 2016,
        tracks: ['Dusk', 'Blue Hour', 'Streetcar', 'Two Sugars', 'Last Table', 'Closing Time'],
      },
    ],
  },
  {
    name: 'Static Bloom',
    genre: 'Shoegaze',
    mood: { energy: 0.66, valence: 0.33, acousticness: 0.09 },
    bio: 'Walls of guitar with a melody hiding somewhere inside.',
    albums: [
      {
        name: 'Soft Focus',
        year: 2024,
        tracks: ['Overexposed', 'Soft Focus', 'Petal', 'Feedback Garden', 'Slow Shutter', 'Bloom'],
      },
    ],
  },
  {
    name: 'Kiko Tanaka',
    genre: 'Electronic',
    mood: { energy: 0.52, valence: 0.58, acousticness: 0.22 },
    bio: 'Beats built from field recordings, cassette hiss and a secondhand sampler.',
    albums: [
      {
        name: 'Pocket Gardens',
        year: 2025,
        tracks: ['Moss', 'Pocket Gardens', 'Rain on Tin', 'Paper Crane', 'Vending Machine', 'Last Train', 'Bonsai'],
      },
      {
        name: 'Tape Weather',
        year: 2021,
        tracks: ['Forecast', 'Drizzle', 'Tape Weather', 'Sun Shower', 'Fog Bank', 'Clearing'],
      },
    ],
  },
  {
    name: 'Marisol Quintero',
    genre: 'Bolero',
    mood: { energy: 0.29, valence: 0.41, acousticness: 0.91 },
    bio: 'A voice for boleros, old and new, with a trio of guitars behind it.',
    albums: [
      {
        name: 'Cartas sin Enviar',
        year: 2019,
        tracks: ['Querido Nadie', 'Tinta Azul', 'Sobre Cerrado', 'Cartas sin Enviar', 'Remitente', 'Posdata'],
      },
    ],
  },
  {
    name: 'Cordillera',
    genre: 'Post-Rock',
    mood: { energy: 0.58, valence: 0.27, acousticness: 0.24 },
    bio: 'Long instrumental pieces that start as a whisper and end as weather.',
    albums: [
      {
        name: 'Altitude',
        year: 2023,
        tracks: ['Base Camp', 'Tree Line', 'Scree', 'Altitude', 'Summit Fever', 'Descent'],
      },
      {
        name: 'Glacier Mouth',
        year: 2018,
        tracks: ['Meltwater', 'Crevasse', 'Glacier Mouth', 'Moraine', 'Terminus'],
      },
    ],
  },
]

/** Original words, written for the showcase, with timestamps for the synced lyrics pane. */
const FEATURED_LYRICS = `[00:04.00]The last bus hums along the bay
[00:09.50]Chrome on the water, night turned grey
[00:15.00]I count the lights from pier to pier
[00:20.50]Every one a year we spent right here
[00:27.00]
[00:28.00]Oh, chrome tides, carry me home
[00:33.50]Past the cranes and the silent phones
[00:39.00]Chrome tides, don't let me drift
[00:44.50]Hold the shoreline while the colours shift
[00:51.00]
[00:52.00]A radio plays two streets away
[00:57.50]Some song we knew but couldn't name
[01:03.00]You'd laugh and hum the missing part
[01:08.50]And keep the tune inside your heart
[01:15.00]
[01:16.00]Oh, chrome tides, carry me home
[01:21.50]Past the cranes and the silent phones
[01:27.00]Chrome tides, don't let me drift
[01:32.50]Hold the shoreline while the colours shift`

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const round = (value, digits = 2) => Number(value.toFixed(digits))

const makeAudioFeatures = mood => ({
  danceability: round(clamp(mood.energy * 0.7 + mood.valence * 0.3 + randomBetween(-0.12, 0.12))),
  energy: round(clamp(mood.energy + randomBetween(-0.1, 0.1))),
  valence: round(clamp(mood.valence + randomBetween(-0.12, 0.12))),
  tempo: round(72 + mood.energy * 70 + randomBetween(-8, 8), 1),
  loudness: round(-16 + mood.energy * 9 + randomBetween(-1, 1), 1),
  key: randomInt(0, 11),
  mode: mood.valence > 0.45 ? 1 : 0,
  acousticness: round(clamp(mood.acousticness + randomBetween(-0.08, 0.08))),
  instrumentalness: round(clamp(mood.valence < 0.3 ? randomBetween(0.7, 0.95) : randomBetween(0.01, 0.25))),
  liveness: round(randomBetween(0.06, 0.32)),
  speechiness: round(randomBetween(0.03, 0.11)),
  source: 'local_worker',
  analyzed_at: '2026-12-10T09:30:00Z',
})

const artists = []
const albums = []
const songs = []
const audioFeaturesBySongId = new Map()
const artistBiosById = new Map()

ARTISTS.forEach((artistSeed, artistIndex) => {
  const artist = {
    type: 'artists',
    id: ulid('ARTIST', artistIndex + 1),
    name: artistSeed.name,
    image: '',
    album_cover: null,
    created_at: `2026-0${(artistIndex % 9) + 1}-12T10:00:00Z`,
    mbid: null,
    is_external: false,
    favorite: artistIndex % 3 === 0,
    rating: 0,
    permissions: { edit: true },
  }

  artist.image = coverUrl('artists', artist.id)
  artists.push(artist)
  artistBiosById.set(artist.id, artistSeed.bio)

  artistSeed.albums.forEach(albumSeed => {
    const album = {
      type: 'albums',
      id: ulid('ALBUMS', albums.length + 1),
      artist_id: artist.id,
      artist_name: artist.name,
      name: albumSeed.name,
      cover: '',
      small_cover: '',
      created_at: `2026-${pad((albums.length % 11) + 1, 2)}-${pad((albums.length % 27) + 1, 2)}T18:00:00Z`,
      mbid: null,
      year: albumSeed.year,
      is_external: false,
      favorite: albums.length % 4 === 0,
      rating: 0,
      length: 0,
      permissions: { edit: true },
      genre: artistSeed.genre,
    }

    album.cover = coverUrl('albums', album.id)
    album.small_cover = album.cover
    artist.album_cover ??= album.cover
    albums.push(album)

    albumSeed.tracks.forEach((title, trackIndex) => {
      const isFeatured = title === 'Chrome Tides'
      const length = isFeatured ? 214 : randomInt(150, 320)

      const song = {
        type: 'songs',
        id: uuid(albums.length, songs.length + 1),
        owner_id: OWNER_ID,
        artist_id: artist.id,
        artist_name: artist.name,
        album_id: album.id,
        album_name: album.name,
        album_artist_id: artist.id,
        album_artist_name: artist.name,
        album_cover: album.cover,
        album_small_cover: album.small_cover,
        title,
        title_sort: title,
        length,
        track: trackIndex + 1,
        track_label: null,
        disc: 1,
        genre: artistSeed.genre,
        year: albumSeed.year,
        lyrics: isFeatured ? FEATURED_LYRICS : '',
        play_count: randomInt(0, 140),
        rating: 0,
        favorite: random() > 0.78 || isFeatured,
        is_public: true,
        mbid: null,
        created_at: album.created_at,
        is_external: false,
      }

      album.length += length
      songs.push(song)
      audioFeaturesBySongId.set(song.id, makeAudioFeatures(artistSeed.mood))
    })
  })
})

const avatarUrl = id => coverUrl('avatars', id)

const people = [
  { name: 'Alex Rivera', email: 'alex@koel.example', role: 'admin' },
  { name: 'Sam Okafor', email: 'sam@koel.example', role: 'user' },
  { name: 'Mei Lindqvist', email: 'mei@koel.example', role: 'user' },
  { name: 'Dani Fuentes', email: 'dani@koel.example', role: 'manager' },
].map((person, index) => ({
  type: 'users',
  id: uuid(8000, index + 1),
  ...person,
  avatar: avatarUrl(`user-${index + 1}`),
  is_prospect: false,
  sso_provider: null,
  sso_id: null,
  has_password: true,
  permissions: { edit: true, delete: index > 0 },
}))

const byTitle = title => songs.find(song => song.title === title)
const byArtist = name => songs.filter(song => song.artist_name === name)
const byAlbum = name => songs.filter(song => song.album_name === name)

const makePlaylist = (index, attributes) => ({
  type: 'playlists',
  id: uuid(9000, index),
  owner_id: OWNER_ID,
  description: '',
  folder_id: null,
  is_smart: false,
  is_collaborative: false,
  rules: [],
  cover: coverUrl('playlists', index),
  permissions: { edit: true, delete: true },
  ...attributes,
})

const playlistFolders = [{ type: 'playlist-folders', id: uuid(9100, 1), name: 'Moods', parent_id: null }]

const energeticRules = [
  {
    id: uuid(9200, 1),
    rules: [
      { id: uuid(9201, 1), model: 'audio_features.energy', operator: 'isGreaterThan', value: [0.75] },
      { id: uuid(9201, 2), model: 'audio_features.tempo', operator: 'isBetween', value: [118, 150] },
      { id: uuid(9201, 3), model: 'audio_features.valence', operator: 'isGreaterThan', value: [0.5] },
    ],
  },
]

const playlists = [
  makePlaylist(1, { name: 'Late Night Drive', description: 'Synths and streetlights for the road home.' }),
  makePlaylist(2, {
    name: 'Sunday Morning',
    description: 'Slow coffee, open windows.',
    folder_id: playlistFolders[0].id,
  }),
  makePlaylist(3, { name: 'Kitchen Dance Party', is_collaborative: true }),
  makePlaylist(4, {
    name: 'High Energy',
    description: 'Fast, loud and happy, picked by the acoustic analysis.',
    is_smart: true,
    rules: energeticRules,
    folder_id: playlistFolders[0].id,
  }),
]

const playlistSongs = new Map([
  [playlists[0].id, [...byArtist('Neon Harbour'), ...byAlbum('Night Bus Home'), ...byAlbum('Tape Weather')]],
  [playlists[1].id, [...byArtist('Glasshouse Quartet'), ...byAlbum('Cauce'), ...byAlbum('Cartas sin Enviar')]],
  [playlists[2].id, [...byArtist('Okapi Sound System'), ...byAlbum('Postales del Verano')]],
  [
    playlists[3].id,
    songs.filter(song => {
      const features = audioFeaturesBySongId.get(song.id)

      return features.energy > 0.75 && features.valence > 0.5
    }),
  ],
])

const genres = [...new Set(songs.map(song => song.genre))].map(name => {
  const genreSongs = songs.filter(song => song.genre === name)

  return {
    type: 'genres',
    id: name.toLowerCase().replaceAll(/[^a-z]+/g, '-'),
    name,
    song_count: genreSongs.length,
    length: genreSongs.reduce((total, song) => total + song.length, 0),
  }
})

const radioStations = [
  { name: 'Harbour FM', description: 'Synthwave around the clock.' },
  { name: 'Radio Cauce', description: 'Folk from both sides of the mountains.' },
  { name: 'The Greenhouse', description: 'Jazz, live from one room.' },
].map((station, index) => ({
  type: 'radio-stations',
  id: ulid('RADIOS', index + 1),
  url: `https://radio.example/stream-${index + 1}`,
  homepage_url: null,
  logo: coverUrl('radio', index + 1),
  is_public: true,
  favorite: index === 0,
  created_at: '2026-10-01T10:00:00Z',
  permissions: { edit: true, delete: true },
  ...station,
}))

const avatarNames = new Map(people.map((person, index) => [`user-${index + 1}`, person.name]))

export const library = {
  avatarNames,
  artists,
  albums,
  songs,
  people,
  playlists,
  playlistFolders,
  playlistSongs,
  genres,
  radioStations,
  audioFeaturesBySongId,
  artistBiosById,
  currentUser: people[0],
  featuredSong: byTitle('Chrome Tides'),
  avatarUrl,
  coverUrl,
  byTitle,
  byAlbum,
  byArtist,
}
