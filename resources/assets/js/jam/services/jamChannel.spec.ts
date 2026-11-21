import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { broadcastSubscriber } from '@/services/broadcastSubscriber'
import { makeAnonymousGuest } from '@/jam/__tests__/fixtures'
import { jamChannel } from '@/jam/services/jamChannel'
import type { JamChannelHandlers } from '@/jam/services/jamChannel'
import { anonymousGuestStore } from '@/jam/stores/anonymousGuestStore'

describe('jamChannel', () => {
  const h = createHarness({
    afterEach: () => {
      anonymousGuestStore.state.guest = null
    },
  })

  const makeEcho = () => {
    const presenceChannel = {
      here: vi.fn().mockReturnThis(),
      joining: vi.fn().mockReturnThis(),
      leaving: vi.fn().mockReturnThis(),
      listen: vi.fn().mockReturnThis(),
    }

    return {
      join: vi.fn().mockReturnValue(presenceChannel),
      leave: vi.fn(),
      disconnect: vi.fn(),
    }
  }

  const handlers = { onConnectionStatus: vi.fn() } as unknown as JamChannelHandlers

  it("has an anonymous guest join through the Jam's own authorization, on a connection of their own", async () => {
    anonymousGuestStore.state.guest = makeAnonymousGuest()
    const echo = makeEcho()
    const newEchoMock = h.mock(broadcastSubscriber, 'newEchoInstance').mockResolvedValue(echo)

    await jamChannel.connect('session-id', handlers)

    expect(newEchoMock).toHaveBeenCalledWith(`${window.KOEL.base_url}api/jam/broadcasting/auth`)
    expect(echo.join).toHaveBeenCalledWith('jam.session-id')

    jamChannel.disconnect()

    expect(echo.leave).toHaveBeenCalledWith('jam.session-id')
    expect(echo.disconnect).toHaveBeenCalled()
  })
})
