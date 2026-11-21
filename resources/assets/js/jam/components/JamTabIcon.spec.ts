import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeJamSession } from '@/jam/__tests__/fixtures'
import { jamStore } from '@/jam/stores/jamStore'
import Component from './JamTabIcon.vue'

describe('jamTabIcon.vue', () => {
  const h = createHarness({
    beforeEach: () => jamStore.reset(),
  })

  it('shows no status outside a Jam', () => {
    h.render(Component)

    expect(screen.queryByTestId('jam-status-dot')).toBeNull()
  })

  it('shows a detached guest as not live', () => {
    jamStore.state.session = makeJamSession()
    jamStore.state.detached = true

    h.render(Component)

    expect(screen.getByTestId('jam-status-dot').classList).toContain('detached')
  })
})
