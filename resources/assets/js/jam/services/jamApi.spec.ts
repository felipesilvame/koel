import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { authService } from '@/services/authService'
import { http } from '@/services/http'
import { jamApi } from '@/jam/services/jamApi'
import { jamDeviceId } from '@/jam/utils/jamDevice'

describe('jamApi', () => {
  const h = createHarness()

  it('sends the leave of a closing page so that it outlives the page', async () => {
    h.mock(authService, 'getApiToken').mockReturnValue('secret-token')
    const fetchMock = vi.spyOn(window, 'fetch').mockResolvedValue(new Response(null, { status: 204 }))

    await jamApi.leaveOnPageClose('session-id')

    expect(fetchMock).toHaveBeenCalledWith(
      `${window.KOEL.base_url}api/jam/session-id/leave`,
      expect.objectContaining({
        method: 'POST',
        keepalive: true,
        headers: expect.objectContaining({ Authorization: 'Bearer secret-token' }),
        body: JSON.stringify({ device: jamDeviceId }),
      }),
    )

    fetchMock.mockRestore()
  })

  it('names this device when syncing and leaving', async () => {
    const getMock = h.mock(http, 'get')
    const postMock = h.mock(http, 'post')

    await jamApi.sync('session-id')
    await jamApi.leave('session-id')

    expect(getMock).toHaveBeenCalledWith(`jam/session-id/sync?device=${jamDeviceId}`)
    expect(postMock).toHaveBeenCalledWith('jam/session-id/leave', { new_host_id: undefined, device: jamDeviceId })
  })
})
