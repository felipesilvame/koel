import { http } from '@/services/http'
import type { StaticJam, StaticJamPayload, StaticJamPreview, StaticJamQuota, StaticJamQuotaChanges } from '@/jam/types'

export const staticJamApi = {
  fetchOwn: () => http.silently.get<{ quota: StaticJamQuota; static_jams: StaticJam[] }>('jam/static'),

  fetchAll: () => http.get<StaticJam[]>('jam/admin/static'),

  fetchOne: (code: StaticJam['code']) => http.get<StaticJam>(`jam/static/${code}`),

  fetchPreview: (code: StaticJam['code']) => http.silently.get<StaticJamPreview>(`jam/static/${code}/preview`),

  create: (payload: StaticJamPayload) => http.post<StaticJam>('jam/static', payload),

  update: (staticJam: StaticJam, payload: StaticJamPayload) =>
    http.patch<StaticJam>(`jam/static/${staticJam.code}`, payload),

  destroy: (staticJam: StaticJam) => http.delete(`jam/static/${staticJam.code}`),

  fetchQuota: (user: User) => http.silently.get<StaticJamQuota>(`jam/admin/users/${user.id}/static-quota`),

  updateQuota: (user: User, changes: StaticJamQuotaChanges) =>
    http.patch<StaticJamQuota>(`jam/admin/users/${user.id}/static-quota`, changes),
}
