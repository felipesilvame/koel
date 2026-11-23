import { fireEvent, screen, waitFor } from '@testing-library/vue'
import { describe, expect, it, vi } from 'vite-plus/test'
import { defineComponent } from 'vue'
import { createHarness } from '@/__tests__/TestHarness'
import { addToHookSlot, removeFilter } from '@/hooks'
import { userStore } from '@/stores/userStore'
import Component from './EditUserForm.vue'

describe('editUserForm.vue', () => {
  const h = createHarness()

  const renderComponent = (user?: User) => {
    user = user ?? h.factory('user').make()

    const rendered = h.render(Component, {
      props: {
        user,
      },
      global: {
        stubs: {
          RolePicker: h.stub('role-picker', true),
        },
      },
    })

    return {
      ...rendered,
      user,
    }
  }

  it('saves what hooks add to the form along with the user', async () => {
    const save = vi.fn()
    const extraFields = defineComponent({
      props: ['user', 'registerSave'],
      setup: props => {
        props.registerSave(save)
        return () => null
      },
    })
    const handle = addToHookSlot('edit-user-form.fields', extraFields)
    h.mock(userStore, 'update')

    renderComponent()
    expect(save).not.toHaveBeenCalled()

    await h.user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(() => expect(save).toHaveBeenCalledOnce())
    removeFilter(handle)
  })

  it('edits a user', async () => {
    const updateMock = h.mock(userStore, 'update')

    const { user } = renderComponent()

    await h.type(screen.getByRole('textbox', { name: 'name' }), 'Jane Doe')
    await h.type(screen.getByPlaceholderText('Leave blank for no changes'), 'new-password-duck')
    await fireEvent.update(screen.getByTestId('role-picker'), 'manager')
    await h.user.click(screen.getByRole('button', { name: 'Update' }))

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(user, {
        name: 'Jane Doe',
        email: user.email,
        role: 'manager',
        password: 'new-password-duck',
      })
    })
  })
})
