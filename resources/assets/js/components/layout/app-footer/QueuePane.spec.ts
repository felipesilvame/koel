import { screen, waitFor } from '@testing-library/vue'
import { reactive } from 'vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { playbackService } from '@/services/QueuePlaybackService'
import { queueStore } from '@/stores/queueStore'
import Component from './QueuePane.vue'

describe('queuePane.vue', () => {
  const h = createHarness({
    beforeEach: () => queueStore.clearSilently(),
  })

  it('lists the queued playables', async () => {
    queueStore.state.playables = reactive(h.factory('song').make(2))

    h.render(Component)

    await waitFor(() => screen.getByTestId('song-list'))
    expect(screen.queryByText('No songs queued.')).toBeNull()
  })

  it('stops playback and clears the queue', async () => {
    h.createAudioPlayer()
    const stopMock = h.mock(playbackService, 'stop')
    const clearMock = h.mock(queueStore, 'clear')
    queueStore.state.playables = reactive(h.factory('song').make(2))
    h.render(Component)

    await h.user.click(screen.getByRole('button', { name: 'Clear queue' }))

    expect(stopMock).toHaveBeenCalled()
    expect(clearMock).toHaveBeenCalled()
  })

  it('offers nothing to clear on an empty queue', () => {
    h.render(Component)

    expect(screen.queryByRole('button', { name: 'Clear queue' })).toBeNull()
  })
})
