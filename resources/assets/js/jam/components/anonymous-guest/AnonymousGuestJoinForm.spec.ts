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

  it('replaces the header logo with the logo of the room it is given', () => {
    h.render(Component, {
      props: {
        room: {
          code: 'synthwave-fm',
          name: 'Midnight Radio',
          description: 'Join anytime.',
          logo: 'https://cdn.test/midnight-radio.png',
          allow_anonymous_guests: true,
        },
      },
    })

    screen.getByRole('heading', { name: 'Midnight Radio' })
    expect(screen.getByRole('img', { name: 'Logo' }).getAttribute('src')).toBe('https://cdn.test/midnight-radio.png')
  })

  it('replaces the default header with the one it is given', () => {
    h.render(Component, {
      props: {
        room: {
          code: 'synthwave-fm',
          name: 'Midnight Radio',
          description: null,
          logo: null,
          allow_anonymous_guests: true,
        },
      },
      slots: { header: '<h2>Custom header</h2>' },
    })

    screen.getByRole('heading', { name: 'Custom header' })
    expect(screen.queryByRole('heading', { name: 'Midnight Radio' })).toBeNull()
  })
})
