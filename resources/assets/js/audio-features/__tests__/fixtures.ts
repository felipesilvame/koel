import type { AudioFeatures, SongAudioFeatures } from '@/audio-features/types'

export const makeAudioFeatures = (overrides: Partial<AudioFeatures> = {}): AudioFeatures => ({
  danceability: 0.81,
  energy: 0.74,
  valence: 0.88,
  tempo: 115.98,
  loudness: -11.71,
  key: 11,
  mode: 0,
  acousticness: 0.06,
  instrumentalness: 0.01,
  liveness: 0.1,
  speechiness: 0.04,
  source: 'local_worker',
  analyzed_at: '2026-11-22T10:00:00.000000Z',
  ...overrides,
})

export const makeSongAudioFeatures = (song: Song, overrides: Partial<SongAudioFeatures> = {}): SongAudioFeatures => ({
  type: 'song-audio-features',
  song_id: song.id,
  analysis_status: 'completed',
  audio_features: makeAudioFeatures(),
  ...overrides,
})
