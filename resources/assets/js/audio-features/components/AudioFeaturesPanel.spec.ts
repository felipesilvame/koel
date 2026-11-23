import { screen } from '@testing-library/vue'
import { afterEach, describe, expect, it, vi } from 'vite-plus/test'
import { nextTick, ref } from 'vue'
import type { Ref } from 'vue'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import { playableStore } from '@/stores/playableStore'
import { makeAudioFeatures } from '@/audio-features/__tests__/fixtures'
import { audioFeatureStore } from '@/audio-features/stores/audioFeatureStore'
import Component from './AudioFeaturesPanel.vue'

describe('audioFeaturesPanel.vue', () => {
  const h = createHarness({
    beforeEach: () => {
      playableStore.vault.clear()
      vi.useFakeTimers({ shouldAdvanceTime: true })
    },
  })

  afterEach(() => vi.useRealTimers())

  const loadSong = (attributes: Partial<Song> = {}) =>
    playableStore.syncWithVault(h.factory('song').make(attributes))[0] as Song

  const renderComponent = async (song: Song, streamable: Ref<Streamable | undefined> = ref(song)) => {
    const fetchMock = h.mock(audioFeatureStore, 'fetchForSong').mockResolvedValue(undefined)

    h.render(Component, {
      global: {
        provide: {
          [CurrentStreamableKey as symbol]: streamable,
        },
      },
    })

    await h.tick(2)

    return { fetchMock, streamable }
  }

  it('shows the features of the playing song', async () => {
    const song = loadSong({ audio_features: makeAudioFeatures(), analysis_status: 'completed' })
    const { fetchMock } = await renderComponent(song)

    expect(fetchMock).toHaveBeenCalledWith(song)
    screen.getByText('116 BPM')
    screen.getByText('B minor')
    screen.getByText('-11.7 LUFS')
    screen.getByText('Local Analysis')
    expect(screen.getByRole('meter', { name: 'Energy' }).getAttribute('aria-valuetext')).toBe('74%')
  })

  it('says when no tempo was detected', async () => {
    await renderComponent(loadSong({ audio_features: makeAudioFeatures({ tempo: 0 }) }))

    screen.getByText('Not detected')
  })

  it('says when the song is yet to be analyzed', async () => {
    await renderComponent(loadSong())

    screen.getByText("This song hasn't been analyzed yet.")
  })

  it('says when the song could not be analyzed', async () => {
    await renderComponent(loadSong({ analysis_status: 'failed' }))

    screen.getByText("This song couldn't be analyzed.")
  })

  it.each(['pending', 'processing'] as const)('keeps checking on a song whose analysis is %s', async status => {
    const song = loadSong({ analysis_status: status })
    const { fetchMock } = await renderComponent(song)
    screen.getByText('Analyzing audio spectrum…')

    await vi.advanceTimersByTimeAsync(15_000)
    expect(fetchMock).toHaveBeenCalledTimes(2)

    song.analysis_status = 'completed'
    await nextTick()
    expect(screen.queryByText('Analyzing audio spectrum…')).toBeNull()

    await vi.advanceTimersByTimeAsync(60_000)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('follows the playing song', async () => {
    const { fetchMock, streamable } = await renderComponent(loadSong())
    const nextSong = loadSong()

    streamable.value = nextSong
    await h.tick()

    expect(fetchMock).toHaveBeenLastCalledWith(nextSong)
  })

  it('lets admins request an analysis', async () => {
    h.actingAsAdmin()
    const song = loadSong({ audio_features: makeAudioFeatures() })
    const analyzeMock = h.mock(audioFeatureStore, 'analyzeSong').mockResolvedValue(undefined)
    await renderComponent(song)

    await h.user.click(screen.getByRole('button', { name: 'Re-analyze Audio' }))

    expect(analyzeMock).toHaveBeenCalledWith(song)
  })

  it('does not let admins request an analysis that is under way', async () => {
    h.actingAsAdmin()
    await renderComponent(loadSong({ analysis_status: 'processing' }))

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Analyze Audio' }).disabled).toBe(true)
  })

  it('does not let other users request an analysis', async () => {
    h.actingAsUser()
    await renderComponent(loadSong())

    expect(screen.queryByRole('button')).toBeNull()
  })
})
