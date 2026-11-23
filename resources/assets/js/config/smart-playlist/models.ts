import { t } from '@/i18n'

const models: SmartPlaylistModel[] = [
  {
    name: 'title',
    type: 'text',
    get label() {
      return t('playlists.rules.models.title')
    },
  },
  {
    name: 'album.name',
    type: 'text',
    get label() {
      return t('playlists.rules.models.album')
    },
  },
  {
    name: 'artist.name',
    type: 'text',
    get label() {
      return t('playlists.rules.models.artist')
    },
  },
  {
    name: 'genre',
    type: 'text',
    get label() {
      return t('playlists.rules.models.genre')
    },
  },
  {
    name: 'year',
    type: 'number',
    get label() {
      return t('playlists.rules.models.year')
    },
  },
  {
    name: 'interactions.play_count',
    type: 'number',
    get label() {
      return t('playlists.rules.models.play_count')
    },
  },
  {
    name: 'interactions.last_played_at',
    type: 'date',
    get label() {
      return t('playlists.rules.models.last_played')
    },
  },
  {
    name: 'length',
    type: 'number',
    get label() {
      return t('playlists.rules.models.length')
    },
    unit: 'seconds',
  },
  {
    name: 'created_at',
    type: 'date',
    get label() {
      return t('playlists.rules.models.date_added')
    },
  },
  {
    name: 'updated_at',
    type: 'date',
    get label() {
      return t('playlists.rules.models.date_modified')
    },
  },
  {
    name: 'audio_features.energy',
    type: 'number',
    get label() {
      return t('features.audio_features.metrics.energy')
    },
    unit: 'ratio',
    step: 'any',
  },
  {
    name: 'audio_features.danceability',
    type: 'number',
    get label() {
      return t('features.audio_features.metrics.danceability')
    },
    unit: 'ratio',
    step: 'any',
  },
  {
    name: 'audio_features.valence',
    type: 'number',
    get label() {
      return t('features.audio_features.metrics.valence')
    },
    unit: 'ratio',
    step: 'any',
  },
  {
    name: 'audio_features.tempo',
    type: 'number',
    get label() {
      return t('features.audio_features.metrics.tempo')
    },
    unit: 'bpm',
    step: 'any',
  },
  {
    name: 'audio_features.acousticness',
    type: 'number',
    get label() {
      return t('features.audio_features.metrics.acousticness')
    },
    unit: 'ratio',
    step: 'any',
  },
]

export default models
