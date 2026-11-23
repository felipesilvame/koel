import { screen, waitFor } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { userStore } from '@/stores/userStore'
import { makeStaticJam } from '@/jam/__tests__/fixtures'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import Component from './CreateStaticJamForm.vue'

describe('createStaticJamForm.vue', () => {
  const h = createHarness({
    beforeEach: () => h.actingAsUser(),
  })

  it('creates a static Jam', async () => {
    const storeMock = h.mock(staticJamStore, 'store').mockResolvedValue(makeStaticJam())

    const { emitted } = h.render(Component)

    await h.type(screen.getByPlaceholderText('Midnight Radio'), 'Synthwave')
    await h.type(screen.getByPlaceholderText('midnight-radio'), 'Synthwave-FM')
    await h.type(screen.getByPlaceholderText('What this room is about'), 'Join anytime.')
    await h.user.selectOptions(screen.getByRole('combobox', { name: 'Theme' }), 'violet')
    await h.user.click(screen.getByRole('checkbox', { name: 'Pause when everyone has left' }))
    await h.user.click(screen.getByRole('button', { name: 'Create' }))

    await waitFor(() => expect(emitted().close).toBeTruthy())

    expect(storeMock).toHaveBeenCalledWith({
      name: 'Synthwave',
      code: 'synthwave-fm',
      description: 'Join anytime.',
      theme: 'violet',
      settings: {
        allow_guest_queue: true,
        allow_guest_control: false,
        allow_anonymous_guests: true,
        auto_pause_when_empty: false,
      },
    })
  })

  it('counts the characters of the description', async () => {
    h.render(Component)

    expect(screen.getByTestId('description-count').textContent?.trim()).toBe('0 / 256')

    await h.type(screen.getByPlaceholderText('What this room is about'), 'Join anytime.')

    expect(screen.getByTestId('description-count').textContent?.trim()).toBe('13 / 256')
  })

  it('shows the permanent link as the code is typed', async () => {
    h.render(Component)

    await h.type(screen.getByPlaceholderText('midnight-radio'), 'Lobby')

    screen.getByText(`${window.KOEL.base_url}jam/s/lobby`)
  })

  it('sends the images picked', async () => {
    const storeMock = h.mock(staticJamStore, 'store').mockResolvedValue(makeStaticJam())
    h.render(Component)

    await h.type(screen.getByPlaceholderText('Midnight Radio'), 'Synthwave')
    await h.user.upload(
      screen.getByLabelText('Pick or paste a logo (optional)'),
      new File(['bytes'], 'logo.png', { type: 'image/png' }),
    )
    await h.user.upload(
      screen.getByLabelText('Pick a link preview image (optional)'),
      new File(['bytes'], 'og.png', { type: 'image/png' }),
    )
    await screen.findByAltText('Link preview image')
    await h.user.click(screen.getByRole('button', { name: 'Create' }))

    await waitFor(() =>
      expect(storeMock).toHaveBeenCalledWith(
        expect.objectContaining({
          logo: 'data:image/png;base64,Ynl0ZXM=',
          og_image: 'data:image/png;base64,Ynl0ZXM=',
        }),
      ),
    )
  })

  it('lets an admin choose whose it is', async () => {
    h.actingAsAdmin()
    h.mock(userStore, 'fetch').mockResolvedValue(undefined)
    const member = h.factory('user').make({ name: 'Ana', is_prospect: false })
    userStore.state.users = [userStore.current, member]
    const storeMock = h.mock(staticJamStore, 'store').mockResolvedValue(makeStaticJam())

    h.render(Component, { props: { choosesOwner: true } })

    await h.user.selectOptions(screen.getByRole('combobox', { name: 'Owner' }), member.id)
    await h.type(screen.getByPlaceholderText('Midnight Radio'), 'A gift')
    await h.user.click(screen.getByRole('button', { name: 'Create' }))

    await waitFor(() => expect(storeMock).toHaveBeenCalledWith(expect.objectContaining({ owner_id: member.id })))
  })
})
