import { sortBy, unionBy } from 'lodash-es'
import { reactive } from 'vue'
import { userStore } from '@/stores/userStore'
import { staticJamApi } from '@/jam/services/staticJamApi'
import type { StaticJam, StaticJamPayload, StaticJamQuota } from '@/jam/types'

const withStaticJam = (staticJams: StaticJam[], staticJam: StaticJam) =>
  sortBy(unionBy([staticJam], staticJams, 'id'), ({ name }) => name.toLowerCase())

const withoutStaticJam = (staticJams: StaticJam[], { id }: StaticJam) =>
  staticJams.filter(staticJam => staticJam.id !== id)

const isOwn = (staticJam: StaticJam) => staticJam.owner.id === userStore.current.id

export const staticJamStore = {
  state: reactive({
    /** The current user's. */
    own: [] as StaticJam[],
    /** Everyone's, which only admins get to see. */
    all: [] as StaticJam[],
    quota: null as StaticJamQuota | null,
  }),

  get isAdmin() {
    return userStore.current?.role === 'admin'
  },

  get canCreate() {
    return Boolean(this.state.quota?.can_create_static_jams)
  },

  /** Someone who may not have static Jams anymore can still delete the ones they have. */
  get canManage() {
    return this.canCreate || this.state.own.length > 0
  },

  /** A room that an admin deactivated takes up no slot. */
  get used() {
    return this.state.own.filter(({ is_active }) => is_active).length
  },

  get max() {
    return this.state.quota?.max_static_jams ?? null
  },

  get quotaUsedUp() {
    return this.max !== null && this.used >= this.max
  },

  canEditRoomsOfUser(userId: User['id']) {
    return this.isAdmin || (this.canCreate && userId === userStore.current?.id)
  },

  async fetchOwn() {
    const { quota, static_jams } = await staticJamApi.fetchOwn()

    this.state.quota = quota
    this.state.own = static_jams
  },

  async fetchAll() {
    this.state.all = await staticJamApi.fetchAll()
  },

  async store(payload: StaticJamPayload) {
    const staticJam = await staticJamApi.create(payload)

    this.put(staticJam)

    return staticJam
  },

  async update(staticJam: StaticJam, payload: StaticJamPayload) {
    const updated = await staticJamApi.update(staticJam, payload)

    this.put(updated)

    return updated
  },

  async destroy(staticJam: StaticJam) {
    await staticJamApi.destroy(staticJam)

    this.state.own = withoutStaticJam(this.state.own, staticJam)
    this.state.all = withoutStaticJam(this.state.all, staticJam)
  },

  put(staticJam: StaticJam) {
    this.state.all = withStaticJam(this.state.all, staticJam)

    if (isOwn(staticJam)) {
      this.state.own = withStaticJam(this.state.own, staticJam)
    }
  },
}
