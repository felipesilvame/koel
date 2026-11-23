import { cleanup, screen, waitFor } from '@testing-library/vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { DialogBoxStub, MessageToasterStub } from '@/__tests__/stubs'
import Router from '@/router'
import { userStore } from '@/stores/userStore'
import { copyText } from '@/utils/helpers'
import { makeJamSession, makeStaticJam, makeStaticJamQuota } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { jamSession } from '@/jam/services/jamSession'
import { jamStore } from '@/jam/stores/jamStore'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import type { StaticJam } from '@/jam/types'
import Component from './StaticJamListItem.vue'

vi.mock('@/utils/helpers', async original => {
  const mod = await original<typeof import('@/utils/helpers')>()
  return { ...mod, copyText: vi.fn() }
})

registerJam()

describe('staticJamListItem.vue', () => {
  const h = createHarness({
    beforeEach: () => jamStore.reset(),
  })

  const renderComponent = (overrides: Partial<StaticJam> = {}, props: object = {}) => {
    const staticJam = makeStaticJam(overrides)

    h.render(Component, { props: { staticJam, ...props } })

    return staticJam
  }

  it('shows what is going on in the room', () => {
    renderComponent({ listeners_count: 2 }, { showsOwner: true })

    screen.getByText('synthwave-fm · 2 listeners · Ana')
  })

  it('opens the room', async () => {
    const joinMock = h.mock(jamSession, 'join')
    const goMock = h.mock(Router, 'go')
    renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() => expect(goMock).toHaveBeenCalledWith('/#/jam'))
    expect(joinMock).toHaveBeenCalledWith('synthwave-fm')
  })

  it('does not leave another Jam to open the room', async () => {
    jamStore.state.session = makeJamSession()
    const joinMock = h.mock(jamSession, 'join')
    const infoMock = h.mock(MessageToasterStub.value, 'info')
    renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'Open' }))

    expect(infoMock).toHaveBeenCalledWith('Leave your current Jam to join this one.')
    expect(joinMock).not.toHaveBeenCalled()
  })

  it('cannot open a room that an admin deactivated', () => {
    renderComponent({ is_active: false })

    screen.getByText('Deactivated')
    expect(screen.queryByRole('button', { name: 'Open' })).toBeNull()
  })

  it('copies the permanent link', async () => {
    renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'Copy permanent link' }))

    expect(copyText).toHaveBeenCalledWith(`${window.KOEL.base_url}jam/s/synthwave-fm`)
  })

  it('can be edited only by those who may have static Jams', () => {
    h.actingAsUser()
    const own = { owner: { id: userStore.current.id, name: 'Me', avatar: '' } }

    staticJamStore.state.quota = makeStaticJamQuota()
    renderComponent(own)
    screen.getByRole('button', { name: 'Edit…' })
    cleanup()

    staticJamStore.state.quota = makeStaticJamQuota({ can_create_static_jams: false })
    renderComponent(own)
    expect(screen.queryByRole('button', { name: 'Edit…' })).toBeNull()
    screen.getByRole('button', { name: 'Delete' })
  })

  it('deletes the room once confirmed', async () => {
    const confirmMock = h.mock(DialogBoxStub.value, 'confirm').mockResolvedValue(false)
    const destroyMock = h.mock(staticJamStore, 'destroy')
    const staticJam = renderComponent()

    await h.user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(destroyMock).not.toHaveBeenCalled()

    confirmMock.mockResolvedValue(true)
    await h.user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(destroyMock).toHaveBeenCalledWith(staticJam)
  })
})
