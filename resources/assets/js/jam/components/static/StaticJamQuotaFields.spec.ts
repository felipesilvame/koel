import { screen } from '@testing-library/vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { http } from '@/services/http'
import { makeStaticJamQuota } from '@/jam/__tests__/fixtures'
import { staticJamApi } from '@/jam/services/staticJamApi'
import Component from './StaticJamQuotaFields.vue'

describe('staticJamQuotaFields.vue', () => {
  const h = createHarness({
    beforeEach: () => h.actingAsAdmin(),
  })

  const renderComponent = (user = h.factory('user').make({ role: 'user' })) => {
    const registerSave = vi.fn()

    h.mock(staticJamApi, 'fetchQuota').mockResolvedValue(
      makeStaticJamQuota({ can_create_static_jams: false, max_static_jams: 1 }),
    )

    h.render(Component, { props: { user, registerSave } })

    return { user, save: () => registerSave.mock.calls[0][0]() }
  }

  it('authorizes a user and raises their limit along with the form', async () => {
    const updateMock = h.mock(staticJamApi, 'updateQuota').mockResolvedValue(makeStaticJamQuota())
    const { user, save } = renderComponent()

    await h.user.click(await screen.findByRole('checkbox', { name: 'Can have static Jams' }))
    await h.type(screen.getByRole('spinbutton'), '3')
    expect(updateMock).not.toHaveBeenCalled()

    await save()

    expect(updateMock).toHaveBeenCalledWith(user, { can_create_static_jams: true, max_static_jams: 3 })
  })

  it('saves nothing when nothing changed', async () => {
    const updateMock = h.mock(staticJamApi, 'updateQuota')
    const { save } = renderComponent()
    await screen.findByTestId('static-jam-quota-fields')

    await save()

    expect(updateMock).not.toHaveBeenCalled()
  })

  it('has nothing to decide about admins', () => {
    renderComponent(h.factory('user').make({ role: 'admin' }))

    screen.getByText('Admins can always have static Jams.')
    expect(staticJamApi.fetchQuota).not.toHaveBeenCalled()
  })

  it('is for admins only', async () => {
    h.actingAsUser()
    const getMock = h.mock(http, 'get')
    renderComponent()
    await h.tick(2)

    expect(screen.queryByTestId('static-jam-quota-fields')).toBeNull()
    expect(getMock).not.toHaveBeenCalled()
  })
})
