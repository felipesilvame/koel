import { screen, waitFor } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import Router from '@/router'
import { makeAnonymousGuest } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import Component from './AnonymousGuestLayout.vue'

registerJam()

describe('anonymousGuestLayout.vue', () => {
  const h = createHarness({
    beforeEach: () => {
      localStorage.clear()
      anonymousGuestStore.state.guest = null
    },
  })

  it('offers to join when no guest is signed in', async () => {
    h.render(Component, { props: { layout: 'jam-guest' } })

    await screen.findByTestId('anonymous-guest-join-form')
  })

  it('stays out of the way of other layouts', () => {
    h.render(Component, { props: { layout: 'auth' } })

    expect(screen.queryByTestId('anonymous-guest-join-form')).toBeNull()
  })

  it('goes back to the join form once the guest is signed out', async () => {
    anonymousGuestStore.state.guest = makeAnonymousGuest()
    const goMock = h.mock(Router, 'go')

    h.render(Component, { props: { layout: 'auth' } })
    anonymousGuestStore.state.guest = null

    await waitFor(() => expect(goMock).toHaveBeenCalledWith(Router.url('jam.join')))
  })
})
