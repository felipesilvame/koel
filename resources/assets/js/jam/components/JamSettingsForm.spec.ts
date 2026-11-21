import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeJamSession } from '@/jam/__tests__/fixtures'
import { jamSession } from '@/jam/services/jamSession'
import Component from './JamSettingsForm.vue'

describe('jamSettingsForm.vue', () => {
  const h = createHarness()

  it('lets the host keep people without an account out', async () => {
    const updateMock = h.mock(jamSession, 'updateSettings')

    h.render(Component, { props: { session: makeJamSession({ name: 'Friday Jam', allow_anonymous_guests: true }) } })
    await h.user.click(screen.getByRole('checkbox', { name: 'People without an account can listen with the code' }))
    await h.user.click(screen.getByRole('button', { name: 'Save' }))

    expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ allow_anonymous_guests: false }))
  })
})
