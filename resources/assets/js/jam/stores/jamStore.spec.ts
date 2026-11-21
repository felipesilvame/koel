import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeAnonymousGuest, makeJamSession } from '@/jam/__tests__/fixtures'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'
import { jamStore } from '@/jam/stores/jamStore'

describe('jamStore', () => {
  createHarness({
    beforeEach: () => {
      jamStore.reset()
      anonymousGuestStore.state.guest = null
    },
  })

  it('lets an anonymous guest do nothing but listen, whatever signed-in guests may do', () => {
    jamStore.state.session = makeJamSession({ allow_guest_control: true, allow_guest_queue: true })

    expect(jamStore.canControl).toBe(true)

    anonymousGuestStore.state.guest = makeAnonymousGuest()

    expect(jamStore.isAnonymousGuest).toBe(true)
    expect(jamStore.canControl).toBe(false)
    expect(jamStore.canAddToQueue).toBe(false)
  })
})
