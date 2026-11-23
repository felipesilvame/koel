import { http } from '@/services/http'
import { playableStore } from '@/stores/playableStore'
import { isSong } from '@/utils/typeGuards'
import type { SongAudioFeatures } from '@/audio-features/types'

export const audioFeatureStore = {
  /** Bring the song up to date wherever it's shown. Songs that aren't loaded are left for when they are. */
  sync({ song_id, audio_features, analysis_status }: SongAudioFeatures) {
    const playable = playableStore.byId(song_id)

    if (playable && isSong(playable)) {
      playable.audio_features = audio_features
      playable.analysis_status = analysis_status
    }
  },

  async fetchForSong(song: Song) {
    this.sync(await http.silently.get<SongAudioFeatures>(`songs/${song.id}/audio-features`))
  },

  async analyzeSong(song: Song) {
    this.sync(await http.post<SongAudioFeatures>(`songs/${song.id}/analyze-features`))
  },
}
