export type AudioFeatureSource = 'annas_archive' | 'local_worker' | 'manual'

export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed'

/** Unless noted otherwise, the metrics range from 0 to 1. */
export interface AudioFeatures {
  danceability: number
  energy: number
  valence: number
  /** In beats per minute, or 0 if the song has no beat to follow. */
  tempo: number
  /** In LUFS. */
  loudness: number
  /** From 0 (C) to 11 (B), or -1 if no key stands out. */
  key: number
  /** 1 for major, 0 for minor. */
  mode: 0 | 1
  acousticness: number
  instrumentalness: number
  liveness: number
  speechiness: number
  source: AudioFeatureSource
  analyzed_at: string | null
}

export interface SongAudioFeatures {
  type: 'song-audio-features'
  song_id: Song['id']
  analysis_status: AnalysisStatus | null
  audio_features: AudioFeatures | null
}
