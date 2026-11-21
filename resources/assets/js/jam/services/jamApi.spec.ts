import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { authService } from '@/services/authService'
import { jamApi } from '@/jam/services/jamApi'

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
      }),
    )

    fetchMock.mockRestore()
  })
})
