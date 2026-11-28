import { describe, expect, it } from 'vite-plus/test'
import { ref } from 'vue'
import { screen } from '@testing-library/vue'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import Component from './FooterRadioStationInfo.vue'

describe('footerRadioStationInfo.vue', () => {
  const h = createHarness()

  const renderComponent = (station?: RadioStation) =>
    h.render(Component, {
      global: {
        provide: {
          [<symbol>CurrentStreamableKey]: ref(station),
        },
      },
    })

  it('shows the name of the current station', () => {
    renderComponent(h.factory('radio-station').make({ name: 'Classic Rock' }))

    screen.getByText('Classic Rock')
  })

  it('opens the player from the logo', async () => {
    const { emitted } = renderComponent(h.factory('radio-station').make())

    await h.user.click(screen.getByRole('button', { name: 'Open player' }))

    expect(emitted().expand).toHaveLength(1)
  })
})
