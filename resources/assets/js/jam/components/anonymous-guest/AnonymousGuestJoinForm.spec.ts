import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { anonymousGuestSession } from '@/jam/services/anonymousGuestSession'
import Component from './AnonymousGuestJoinForm.vue'

describe('anonymousGuestJoinForm.vue', () => {
  const h = createHarness()

  it('joins with the code and the name typed in', async () => {
    const joinMock = h.mock(anonymousGuestSession, 'join')

    h.render(Component)
    await h.user.type(screen.getByPlaceholderText('ABC234'), 'xyz789')
    await h.user.type(screen.getByPlaceholderText('How the others see you'), '  Bea ')
    await h.user.click(screen.getByRole('button', { name: 'Join' }))

    expect(joinMock).toHaveBeenCalledWith({ code: 'XYZ789', name: 'Bea' })
  })

  it('starts with the code and the name it is given', () => {
    h.render(Component, { props: { code: 'ABC234', name: 'Bea' } })

    expect(screen.getByPlaceholderText<HTMLInputElement>('ABC234').value).toBe('ABC234')
    expect(screen.getByPlaceholderText<HTMLInputElement>('How the others see you').value).toBe('Bea')
  })
})
