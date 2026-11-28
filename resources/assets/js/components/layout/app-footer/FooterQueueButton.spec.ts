import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import Router from '@/router'
import { cache } from '@/services/cache'
import Component from './FooterQueueButton.vue'

describe('footerQueueButton.vue', () => {
  const h = createHarness()

  it('goes to queue screen, scrolled to the current playable', async () => {
    const goMock = h.mock(Router, 'go')
    const setMock = h.mock(cache, 'set')
    h.render(Component)

    await h.user.click(screen.getByRole('button'))
    expect(goMock).toHaveBeenCalledWith('/#/queue')
    expect(setMock).toHaveBeenCalledWith('scroll-to-current-in-queue', true)
  })

  it('goes back if current screen is Queue', async () => {
    h.router.$currentRoute.value = {
      screen: 'Queue',
      path: '/queue',
    }

    const goMock = h.mock(Router, 'go')
    h.render(Component)

    await h.user.click(screen.getByRole('button'))
    expect(goMock).toHaveBeenCalledWith(-1)
  })
})
