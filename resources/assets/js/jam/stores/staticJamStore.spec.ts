import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { http } from '@/services/http'
import { userStore } from '@/stores/userStore'
import { makeStaticJam, makeStaticJamQuota } from '@/jam/__tests__/fixtures'
import { staticJamStore } from '@/jam/stores/staticJamStore'
import type { StaticJam } from '@/jam/types'

describe('staticJamStore', () => {
  const h = createHarness({
    beforeEach: () => {
      h.actingAsUser()
      Object.assign(staticJamStore.state, { own: [], all: [], quota: makeStaticJamQuota() })
    },
  })

  const ownedByMe = (overrides: Partial<StaticJam> = {}) =>
    makeStaticJam({ owner: { id: userStore.current.id, name: 'Me', avatar: '' }, ...overrides })

  it('fetches the rooms and the limit of the current user', async () => {
    const staticJam = ownedByMe()
    const quota = makeStaticJamQuota({ max_static_jams: 3, used: 1 })
    h.mock(http, 'get').mockResolvedValue({ quota, static_jams: [staticJam] })

    await staticJamStore.fetchOwn()

    expect(staticJamStore.canCreate).toBe(true)
    expect(staticJamStore.max).toBe(3)
    expect(staticJamStore.state.own).toEqual([staticJam])
  })

  it('has reached the limit until a room is deleted or deactivated', () => {
    staticJamStore.state.own = [ownedByMe()]
    expect(staticJamStore.quotaUsedUp).toBe(true)

    staticJamStore.put({ ...staticJamStore.state.own[0], is_active: false })
    expect(staticJamStore.quotaUsedUp).toBe(false)
  })

  it('never reaches a limit that is not there', () => {
    staticJamStore.state.quota = makeStaticJamQuota({ max_static_jams: null })
    staticJamStore.state.own = [ownedByMe(), ownedByMe()]

    expect(staticJamStore.quotaUsedUp).toBe(false)
  })

  it('lists a new room in order', async () => {
    staticJamStore.state.own = [ownedByMe({ name: 'Zen' })]
    h.mock(http, 'post').mockResolvedValue(ownedByMe({ name: 'ambient' }))

    await staticJamStore.store({ name: 'ambient' })

    expect(staticJamStore.state.own.map(({ name }) => name)).toEqual(['ambient', 'Zen'])
  })

  it("keeps a room created for someone else out of the admin's own", async () => {
    h.mock(http, 'post').mockResolvedValue(makeStaticJam())

    await staticJamStore.store({ name: 'A gift', owner_id: 'someone' })

    expect(staticJamStore.state.own).toHaveLength(0)
    expect(staticJamStore.state.all).toHaveLength(1)
  })

  it('updates a room by the code it had, and shows it under the new one', async () => {
    const staticJam = ownedByMe({ code: 'lobby' })
    staticJamStore.state.own = [staticJam]
    const patchMock = h.mock(http, 'patch').mockResolvedValue({ ...staticJam, code: 'lounge' })

    await staticJamStore.update(staticJam, { code: 'lounge' })

    expect(patchMock).toHaveBeenCalledWith('jam/static/lobby', { code: 'lounge' })
    expect(staticJamStore.state.own.map(({ code }) => code)).toEqual(['lounge'])
  })

  it('deletes a room', async () => {
    const staticJam = ownedByMe()
    staticJamStore.state.own = [staticJam]
    staticJamStore.state.all = [staticJam]
    h.mock(http, 'delete')

    await staticJamStore.destroy(staticJam)

    expect(staticJamStore.state.own).toHaveLength(0)
    expect(staticJamStore.state.all).toHaveLength(0)
  })

  it('lets owners edit their rooms only while they may have them', () => {
    expect(staticJamStore.canEditRoomsOfUser(userStore.current.id)).toBe(true)
    expect(staticJamStore.canEditRoomsOfUser('someone')).toBe(false)

    staticJamStore.state.quota = makeStaticJamQuota({ can_create_static_jams: false })
    expect(staticJamStore.canEditRoomsOfUser(userStore.current.id)).toBe(false)
  })

  it('lets owners who lost the permission manage the rooms they still have', () => {
    staticJamStore.state.quota = makeStaticJamQuota({ can_create_static_jams: false })
    expect(staticJamStore.canManage).toBe(false)

    staticJamStore.state.own = [ownedByMe()]
    expect(staticJamStore.canManage).toBe(true)
  })

  it('lets admins edit any room', () => {
    h.actingAsAdmin()

    expect(staticJamStore.canEditRoomsOfUser('someone')).toBe(true)
  })
})
