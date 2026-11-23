import { screen, waitFor } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeStaticJam } from '@/jam/__tests__/fixtures'
import { staticJamApi } from '@/jam/services/staticJamApi'
import Component from './JamRoomEditButton.vue'

describe('jamRoomEditButton.vue', () => {
  const h = createHarness()

  it('fetches what the room does not carry before editing it', async () => {
    const fetchMock = h.mock(staticJamApi, 'fetchOne').mockResolvedValue(makeStaticJam())
    h.render(Component, { props: { code: 'lobby' } })

    await h.user.click(screen.getByRole('button', { name: 'Edit this room' }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('lobby'))
  })
})
