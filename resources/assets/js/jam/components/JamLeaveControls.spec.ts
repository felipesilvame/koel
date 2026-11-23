import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeJamParticipant } from '@/jam/__tests__/fixtures'
import Component from './JamLeaveControls.vue'

describe('jamLeaveControls.vue', () => {
  const h = createHarness()

  const host = makeJamParticipant({ name: 'Host', role: 'host' })

  it('hands over to a guest who joined after the controls were shown', async () => {
    const { emitted, rerender } = h.render(Component, { props: { participants: [host], isHost: true } })
    const latecomer = makeJamParticipant({ name: 'Latecomer' })

    await rerender({ participants: [host, latecomer], isHost: true })
    await h.user.click(screen.getByRole('button', { name: 'Hand over and leave' }))

    expect(emitted().leave).toEqual([[latecomer.id]])
  })

  it('never hands over to an anonymous guest', () => {
    const guest = makeJamParticipant({ name: 'Bea' })
    const anonymousGuest = makeJamParticipant({ name: 'Visitor', role: 'anonymous-guest' })

    h.render(Component, { props: { participants: [host, anonymousGuest, guest], isHost: true } })

    expect(screen.getAllByRole('option').map(({ textContent }) => textContent?.trim())).toEqual(['Bea'])
  })

  it('lets the host of a static Jam leave without ending it', async () => {
    const { emitted } = h.render(Component, { props: { participants: [host], isHost: true, isStatic: true } })

    await h.user.click(screen.getByRole('button', { name: 'Leave the Jam' }))

    expect(emitted().leave).toEqual([[]])
    expect(screen.queryByRole('button', { name: 'End for everyone' })).toBeNull()
  })

  it('lets a guest leave', async () => {
    const { emitted } = h.render(Component, { props: { participants: [host], isHost: false } })

    await h.user.click(screen.getByRole('button', { name: 'Leave the Jam' }))

    expect(emitted().leave).toEqual([[]])
  })
})
