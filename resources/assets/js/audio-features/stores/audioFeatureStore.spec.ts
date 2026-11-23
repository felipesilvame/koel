import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { http } from '@/services/http'
import { playableStore } from '@/stores/playableStore'
import { makeAudioFeatures, makeSongAudioFeatures } from '@/audio-features/__tests__/fixtures'
import { audioFeatureStore } from './audioFeatureStore'

describe('audioFeatureStore', () => {
  const h = createHarness({
    beforeEach: () => playableStore.vault.clear(),
  })

  const loadSong = () => playableStore.syncWithVault(h.factory('song').make())[0] as Song

  it('fetches the features of a song', async () => {
    const song = loadSong()
    const getMock = h.mock(http, 'get').mockResolvedValue(makeSongAudioFeatures(song))

    await audioFeatureStore.fetchForSong(song)

    expect(getMock).toHaveBeenCalledWith(`songs/${song.id}/audio-features`)
    expect(song.audio_features).toEqual(makeAudioFeatures())
    expect(song.analysis_status).toBe('completed')
  })

  it('requests an analysis and keeps the features it has until then', async () => {
    const song = loadSong()
    const postMock = h.mock(http, 'post').mockResolvedValue(makeSongAudioFeatures(song, { analysis_status: 'pending' }))

    await audioFeatureStore.analyzeSong(song)

    expect(postMock).toHaveBeenCalledWith(`songs/${song.id}/analyze-features`)
    expect(song.analysis_status).toBe('pending')
    expect(song.audio_features).toEqual(makeAudioFeatures())
  })

  it('leaves songs that are not loaded alone', () => {
    const song = h.factory('song').make()

    audioFeatureStore.sync(makeSongAudioFeatures(song))

    expect(playableStore.byId(song.id)).toBeUndefined()
  })
})
