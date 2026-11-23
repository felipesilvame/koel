import { screen, waitFor } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeStaticJam } from '@/jam/__tests__/fixtures'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import Component from './EditStaticJamForm.vue'

describe('editStaticJamForm.vue', () => {
  const h = createHarness({
    beforeEach: () => h.actingAsUser(),
  })

  const renderComponent = () => {
    const staticJam = makeStaticJam({ logo: 'https://example.com/logo.webp' })
    const updateMock = h.mock(staticJamStore, 'update').mockResolvedValue(staticJam)

    h.render(Component, { props: { staticJam } })

    return { staticJam, updateMock }
  }

  it('saves the changes, leaving the images as they are', async () => {
    const { staticJam, updateMock } = renderComponent()

    await h.type(screen.getByPlaceholderText('Midnight Radio'), 'The Lounge')
    await h.user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(updateMock).toHaveBeenCalled())

    expect(updateMock).toHaveBeenCalledWith(staticJam, {
      name: 'The Lounge',
      code: staticJam.code,
      description: staticJam.description,
      theme: staticJam.theme,
      settings: staticJam.settings,
    })
  })

  it('lets only admins close a room to listeners', async () => {
    renderComponent()
    expect(screen.queryByRole('checkbox', { name: 'Open to listeners' })).toBeNull()

    h.actingAsAdmin()
    const { updateMock, staticJam } = renderComponent()
    await h.user.click(screen.getByRole('checkbox', { name: 'Open to listeners' }))
    await h.user.click(screen.getAllByRole('button', { name: 'Save' }).at(-1)!)

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith(staticJam, expect.objectContaining({ is_active: false })),
    )
  })
})
