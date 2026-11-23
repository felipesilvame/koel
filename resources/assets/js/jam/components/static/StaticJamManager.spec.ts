import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { makeStaticJam, makeStaticJamQuota } from '@/jam/__tests__/fixtures'
import { registerJam } from '@/jam/registerJam'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import type { StaticJam, StaticJamQuota } from '@/jam/types'
import Component from './StaticJamManager.vue'

registerJam()

describe('staticJamManager.vue', () => {
  const h = createHarness()

  const renderComponent = (quota: Partial<StaticJamQuota>, own: StaticJam[]) => {
    h.mock(staticJamStore, 'fetchOwn').mockResolvedValue(undefined)
    Object.assign(staticJamStore.state, { own, quota: makeStaticJamQuota(quota) })

    h.render(Component)
  }

  it('shows how much of the limit is used', () => {
    renderComponent({ max_static_jams: 3 }, [makeStaticJam(), makeStaticJam()])

    expect(screen.getByTestId('static-jam-quota').textContent).toBe('2 of 3 used')
    expect(screen.getAllByTestId('static-jam-list-item')).toHaveLength(2)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'New static Jam' }).disabled).toBe(false)
  })

  it('creates no more once the limit is reached', () => {
    renderComponent({ max_static_jams: 1 }, [makeStaticJam()])

    screen.getByText(/You have used all of your static Jams/)
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'New static Jam' }).disabled).toBe(true)
  })

  it('creates nothing for an owner who lost the permission, and says what is left to do', () => {
    renderComponent({ can_create_static_jams: false }, [makeStaticJam()])

    screen.getByText(/You can still delete the ones you have/)
    expect(screen.queryByRole('button', { name: 'New static Jam' })).toBeNull()
    expect(screen.getAllByTestId('static-jam-list-item')).toHaveLength(1)
  })

  it('has no limit for admins', () => {
    renderComponent({ max_static_jams: null }, [makeStaticJam()])

    expect(screen.getByTestId('static-jam-quota').textContent).toBe('1 used, no limit')
  })
})
