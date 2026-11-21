import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { DialogBoxStub } from '@/__tests__/stubs'
import { makeJamParticipant, makeJamSession } from '@/jam/__tests__/fixtures'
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
})
