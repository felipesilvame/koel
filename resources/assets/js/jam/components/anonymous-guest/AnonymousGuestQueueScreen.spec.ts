import { screen, within } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { reactive } from 'vue'
import { createHarness } from '@/__tests__/TestHarness'
import { queueStore } from '@/stores/queueStore'
import { makeJamPlaybackState } from '@/jam/__tests__/fixtures'
import { jamStore } from '@/jam/stores/jamStore'
import Component from './AnonymousGuestQueueScreen.vue'

describe('anonymousGuestQueueScreen.vue', () => {
  const h = createHarness({
    beforeEach: () => {
      jamStore.reset()
      queueStore.clearSilently()
    },
  })

  it("lists the Jam's queue and marks the song it plays", () => {
    const [first, second] = h.factory('song').make(2)
    queueStore.state.playables = reactive([first, second])
    jamStore.state.playback = makeJamPlaybackState({ current_song_id: second.id })

    h.render(Component)

    const items = within(screen.getByTestId('anonymous-guest-queue')).getAllByRole('listitem')

    expect(items).toHaveLength(2)
    within(items[0]).getByText(first.title)
    expect(within(items[0]).queryByText('Now playing')).toBeNull()
    within(items[1]).getByText('Now playing')
  })

  it('says when nothing is queued', () => {
    h.render(Component)

    screen.getByText('Nothing is queued yet.')
  })
})
