interface SideSheetExtraTabNames {
  AudioFeatures: true
}

interface Song {
  audio_features?: import('@/audio-features/types').AudioFeatures | null
  analysis_status?: import('@/audio-features/types').AnalysisStatus | null
}
