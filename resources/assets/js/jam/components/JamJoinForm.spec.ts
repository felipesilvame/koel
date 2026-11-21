import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { jamSession } from '@/jam/services/jamSession'
import Component from './JamJoinForm.vue'

describe('jamJoinForm.vue', () => {
  const h = createHarness()

  it('joins with the code typed in, whatever its case', async () => {
    const joinMock = h.mock(jamSession, 'join')

    h.render(Component)
    await h.user.type(screen.getByPlaceholderText('ABC234'), 'xyz789')
    await h.user.click(screen.getByRole('button', { name: 'Join' }))

    expect(joinMock).toHaveBeenCalledWith('XYZ789')
  })

  it('starts with the code from an invite link', () => {
    h.render(Component, { props: { code: 'abc234' } })

    expect(screen.getByPlaceholderText<HTMLInputElement>('ABC234').value).toBe('ABC234')
  })
})
