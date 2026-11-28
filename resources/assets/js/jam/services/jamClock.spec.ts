import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { jamApi } from '@/jam/services/jamApi'
import { CLOCK_RECALIBRATION_INTERVAL_MS, estimateClockOffset, jamClock } from '@/jam/services/jamClock'
import { jamStore } from '@/jam/stores/jamStore'

describe('jamClock', () => {
  const h = createHarness({
    beforeEach: () => jamStore.reset(),
  })

  it('trusts the sample with the shortest round trip', () => {
    const estimate = estimateClockOffset([
      { sentAtMs: 1_000, receivedAtMs: 1_400, serverTimeMs: 6_000 },
      { sentAtMs: 2_000, receivedAtMs: 2_100, serverTimeMs: 7_050 },
    ])

    expect(estimate).toEqual({ offsetMs: 5_000, roundTripMs: 100 })
  })

  it('stores the estimated offset', async () => {
    h.mock(jamApi, 'fetchServerTime').mockImplementation(async () => ({ server_time_ms: Date.now() + 60_000 }))

    await jamClock.calibrate()

    expect(Math.abs(jamStore.state.clockOffsetMs - 60_000)).toBeLessThan(50)
    expect(jamStore.state.roundTripMs).not.toBeNull()
  })

  it('reads the server clock again only once the last reading is old', async () => {
    vi.useFakeTimers()
    const fetchMock = h.mock(jamApi, 'fetchServerTime').mockResolvedValue({ server_time_ms: 0 })
    await jamClock.calibrate()
    fetchMock.mockClear()

    await jamClock.calibrateIfStale()

    expect(fetchMock).not.toHaveBeenCalled()

    vi.advanceTimersByTime(CLOCK_RECALIBRATION_INTERVAL_MS)
    await jamClock.calibrateIfStale()

    expect(fetchMock).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('keeps the previous offset when the server cannot be reached', async () => {
    jamStore.state.clockOffsetMs = 42
    h.mock(jamApi, 'fetchServerTime').mockRejectedValue(new Error('offline'))

    await jamClock.calibrate()

    expect(jamStore.state.clockOffsetMs).toBe(42)
  })
})
