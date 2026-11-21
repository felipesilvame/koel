import { authService } from '@/services/authService'
import { http } from '@/services/http'
import type {
  JamPlaybackCommand,
  JamPlaybackState,
  JamQueuePayload,
  JamSession,
  JamSessionSettings,
  JamSyncPayload,
} from '@/jam/types'

export const jamApi = {
  create: (settings: JamSessionSettings = {}) => http.post<JamSession>('jam', settings),

  join: (code: string) => http.post<JamSession>('jam/join', { code }),

  async fetchCurrent() {
    const session = await http.silently.get<JamSession | ''>('jam/current')

    return session || null
  },

  sync: (sessionId: JamSession['id']) => http.silently.get<JamSyncPayload>(`jam/${sessionId}/sync`),

  fetchQueue: (sessionId: JamSession['id']) => http.silently.get<JamQueuePayload>(`jam/${sessionId}/queue`),

  replaceQueue: (sessionId: JamSession['id'], songIds: Playable['id'][], playSongId?: Playable['id']) =>
    http.silently.put<JamSyncPayload>(`jam/${sessionId}/queue`, { song_ids: songIds, play_song_id: playSongId }),

  control: (sessionId: JamSession['id'], command: JamPlaybackCommand) =>
    http.silently.post<JamPlaybackState>(`jam/${sessionId}/playback`, command),

  update: (sessionId: JamSession['id'], settings: JamSessionSettings) =>
    http.patch<JamSession>(`jam/${sessionId}`, settings),

  leave: (sessionId: JamSession['id'], newHostId?: User['id']) =>
    http.post(`jam/${sessionId}/leave`, { new_host_id: newHostId }),

  /**
   * A closing page cancels its pending requests unless they are sent with `keepalive`, which Koel's http
   * client can't do, so this one goes through `fetch` with the headers the client would add.
   */
  leaveOnPageClose: (sessionId: JamSession['id']) =>
    fetch(`${window.KOEL.base_url}api/jam/${sessionId}/leave`, {
      method: 'POST',
      keepalive: true,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Api-Version': 'v7',
        Authorization: `Bearer ${authService.getApiToken()}`,
      },
      body: '{}',
    }),

  close: (sessionId: JamSession['id']) => http.delete(`jam/${sessionId}`),

  removeParticipant: (sessionId: JamSession['id'], participantId: User['id']) =>
    http.delete(`jam/${sessionId}/participants/${participantId}`),

  fetchServerTime: () => http.silently.get<{ server_time_ms: number }>('jam/clock'),
}
