import { screen } from '@testing-library/vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { copyText } from '@/utils/helpers'
import { jamInviteShareLink } from '@/jam/utils/inviteLink'
import Component from './JamInvite.vue'

vi.mock('@/utils/helpers', async original => {
  const mod = await original<typeof import('@/utils/helpers')>()
  return { ...mod, copyText: vi.fn() }
})

describe('jamInvite.vue', () => {
  const h = createHarness()

  it('copies the invite link', async () => {
    h.render(Component, { props: { code: 'ABC234' } })

    await h.user.click(screen.getByRole('button', { name: 'Copy invite link' }))

    expect(copyText).toHaveBeenCalledWith(jamInviteShareLink('ABC234'))
  })

  it('copies the permanent link of a static Jam', async () => {
    h.render(Component, { props: { code: 'synthwave-fm', isStatic: true } })

    await h.user.click(screen.getByRole('button', { name: 'Copy permanent link' }))

    expect(copyText).toHaveBeenCalledWith(jamInviteShareLink('synthwave-fm', true))
  })

  it('copies the bare code from an icon-only button', async () => {
    h.render(Component, { props: { code: 'ABC234' } })

    await h.user.click(screen.getByTestId('copy-jam-code'))

    expect(copyText).toHaveBeenCalledWith('ABC234')
  })
})
