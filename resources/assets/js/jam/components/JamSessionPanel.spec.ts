import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { DialogBoxStub } from '@/__tests__/stubs'
import { makeJamParticipant, makeJamRoom, makeJamSession } from '@/jam/__tests__/fixtures'
import { jamSession } from '@/jam/services/jamSession'
import Component from './JamSessionPanel.vue'

describe('jamSessionPanel.vue', () => {
  const h = createHarness()

  it('tells an anonymous guest they only listen, and lets them leave', async () => {
    const confirmMock = h.mock(DialogBoxStub.value, 'confirm').mockResolvedValue(true)
    const leaveMock = h.mock(jamSession, 'leave')

    h.render(Component, {
      props: {
        session: makeJamSession({ participants: [makeJamParticipant({ role: 'host' })] }),
        onlineIds: [],
        isHost: false,
        isAnonymousGuest: true,
        canControl: false,
        canAddToQueue: false,
      },
    })

    screen.getByText(/You are listening along as a guest/)

    await h.user.click(screen.getByRole('button', { name: 'Leave the Jam' }))

    expect(confirmMock).toHaveBeenCalledWith('Leave the Jam?')
    expect(leaveMock).toHaveBeenCalled()
  })

  const renderStaticRoom = (props: object = {}) => {
    const owner = makeJamParticipant({ role: 'host' })

    h.render(Component, {
      props: {
        session: makeJamSession({
          code: 'synthwave-fm',
          host_id: owner.id,
          participants: [owner],
          static_jam: makeJamRoom({ owner_id: owner.id }),
        }),
        onlineIds: [],
        isHost: true,
        isAnonymousGuest: false,
        canControl: true,
        canAddToQueue: true,
        ...props,
      },
    })
  }

  it("leaves a static Jam's settings to the static Jam, for those who can edit it", () => {
    renderStaticRoom({ canEditRoom: true })

    screen.getByRole('button', { name: 'Edit this room' })
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()
    expect(screen.queryByText(/The host is away/)).toBeNull()
  })

  it('tells a stand-in host nothing about editing the room', () => {
    renderStaticRoom()

    expect(screen.queryByRole('button', { name: 'Edit this room' })).toBeNull()
  })

  it('tells when the host of a static Jam is away', () => {
    renderStaticRoom({
      session: makeJamSession({ participants: [makeJamParticipant()], static_jam: makeJamRoom() }),
      isHost: false,
    })

    screen.getByText(/The host is away/)
  })
})
