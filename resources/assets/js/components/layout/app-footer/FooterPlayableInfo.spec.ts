import { describe, expect, it } from 'vite-plus/test'
import { ref } from 'vue'
import { screen } from '@testing-library/vue'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import Component from './FooterPlayableInfo.vue'

describe('footerPlayableInfo.vue', () => {
  const h = createHarness()

  const renderComponent = (playable?: Playable) =>
    h.render(Component, {
      global: {
        provide: {
          [<symbol>CurrentStreamableKey]: ref(playable),
        },
      },
    })

  it('shows the title of the current playable', () => {
    renderComponent(h.factory('song').make({ title: 'Talk To You' }))

    screen.getByText('Talk To You')
  })

  it('opens the player from the cover', async () => {
    const { emitted } = renderComponent(h.factory('song').make())

    await h.user.click(screen.getByRole('button', { name: 'Open player' }))

    expect(emitted().expand).toHaveLength(1)
  })

  it('has no player to open without a current playable', () => {
    renderComponent()

    expect(screen.getByRole('button', { name: 'Open player' }).hasAttribute('disabled')).toBe(true)
  })
})
