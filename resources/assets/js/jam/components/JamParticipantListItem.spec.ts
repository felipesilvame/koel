import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { DialogBoxStub } from '@/__tests__/stubs'
import { makeJamParticipant } from '@/jam/__tests__/fixtures'
import { jamSession } from '@/jam/services/jamSession'
import type { JamParticipant } from '@/jam/types'
import Component from './JamParticipantListItem.vue'

describe('jamParticipantListItem.vue', () => {
  const h = createHarness()

  const renderComponent = (participant: JamParticipant, manageable = true) =>
    h.render(Component, {
      props: {
        participant,
        manageable,
        online: true,
      },
    })

  it('lets the host remove a guest', async () => {
    h.mock(DialogBoxStub.value, 'confirm').mockResolvedValue(true)
    const removeMock = h.mock(jamSession, 'removeParticipant')
    const guest = makeJamParticipant({ name: 'Bea' })

    renderComponent(guest)
    await h.user.click(screen.getByRole('button', { name: 'Remove' }))

    expect(removeMock).toHaveBeenCalledWith(guest)
  })

  it('keeps the guest when the host thinks better of it', async () => {
    h.mock(DialogBoxStub.value, 'confirm').mockResolvedValue(false)
    const removeMock = h.mock(jamSession, 'removeParticipant')

    renderComponent(makeJamParticipant())
    await h.user.click(screen.getByRole('button', { name: 'Remove' }))

    expect(removeMock).not.toHaveBeenCalled()
  })

  it('marks a participant without an account as a guest', () => {
    renderComponent(makeJamParticipant({ role: 'anonymous-guest' }))

    screen.getByTitle('Listening without an account')
  })

  it('cannot remove the host', () => {
    renderComponent(makeJamParticipant({ role: 'host' }))

    screen.getByText('Host')
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })

  it('does not let guests remove anyone', () => {
    renderComponent(makeJamParticipant(), false)

    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })
})
