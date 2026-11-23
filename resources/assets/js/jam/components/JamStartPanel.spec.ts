import { screen } from '@testing-library/vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { registerJam } from '@/jam/registerJam'
import { staticJamApi } from '@/jam/services/staticJamApi'
import type { StaticJamPreview } from '@/jam/types'
import { logger } from '@/utils/logger'
import Component from './JamStartPanel.vue'

registerJam()

describe('jamStartPanel.vue', () => {
  const h = createHarness()

  const room: StaticJamPreview = {
    code: 'synthwave-fm',
    name: 'Midnight Radio',
    description: 'Join anytime.',
    logo: 'https://cdn.test/midnight-radio.png',
    allow_anonymous_guests: true,
  }

  it('shows the name, description and logo of the static Jam whose link is open', async () => {
    const fetchMock = h.mock(staticJamApi, 'fetchPreview').mockResolvedValue(room)

    h.visit('/jam/s/Synthwave-FM')
    const { container } = h.render(Component, { props: { code: 'synthwave-fm' } })

    await screen.findByRole('heading', { name: 'Midnight Radio' })
    screen.getByText('Join anytime.')
    expect(container.querySelector<HTMLImageElement>('img')?.getAttribute('src')).toBe(room.logo)
    expect(fetchMock).toHaveBeenCalledWith('synthwave-fm')
  })

  it('shows the name of a static Jam without a logo, with no image', async () => {
    h.mock(staticJamApi, 'fetchPreview').mockResolvedValue({ ...room, logo: null })

    h.visit('/jam/s/Synthwave-FM')
    const { container } = h.render(Component, { props: { code: 'synthwave-fm' } })

    await screen.findByRole('heading', { name: 'Midnight Radio' })
    expect(container.querySelector('img')).toBeNull()
  })

  it('does not look up a room for a Jam invite code', () => {
    const fetchMock = h.mock(staticJamApi, 'fetchPreview')

    h.visit('/jam/join/ABC234')
    h.render(Component, { props: { code: 'ABC234' } })

    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.queryByRole('heading', { name: 'Midnight Radio' })).toBeNull()
  })

  it('still offers to join when the static Jam is unknown', async () => {
    const error = new Error('Not found')
    h.mock(staticJamApi, 'fetchPreview').mockRejectedValue(error)
    const warnMock = h.mock(logger, 'warn')

    h.visit('/jam/s/unknown-room')
    h.render(Component, { props: { code: 'unknown-room' } })

    await vi.waitFor(() => expect(warnMock).toHaveBeenCalledWith(error))
    screen.getByPlaceholderText('ABC234')
    expect(screen.queryByRole('heading', { name: 'Midnight Radio' })).toBeNull()
  })
})
