import { jamApi } from '@/jam/services/jamApi'
import { jamStore } from '@/jam/stores/jamStore'
import { logger } from '@/utils/logger'

const SAMPLE_COUNT = 3
export const CLOCK_RECALIBRATION_INTERVAL_MS = 60_000

let calibratedAtMs = 0

export interface ClockSample {
  sentAtMs: number
  receivedAtMs: number
  serverTimeMs: number
}

/**
 * The sample with the shortest round trip is the least distorted by the network. Assuming the request and the
 * response took equally long, the server read its clock halfway through the round trip.
 */
export const estimateClockOffset = (samples: ClockSample[]) => {
  const roundTripOf = ({ sentAtMs, receivedAtMs }: ClockSample) => receivedAtMs - sentAtMs

  const fastest = samples.reduce((best, sample) => (roundTripOf(sample) < roundTripOf(best) ? sample : best))
  const roundTripMs = roundTripOf(fastest)

  return {
    offsetMs: Math.round(fastest.serverTimeMs - (fastest.sentAtMs + roundTripMs / 2)),
    roundTripMs,
  }
}

const takeSample = async (): Promise<ClockSample> => {
  const sentAtMs = Date.now()
  const { server_time_ms: serverTimeMs } = await jamApi.fetchServerTime()

  return { sentAtMs, receivedAtMs: Date.now(), serverTimeMs }
}

export const jamClock = {
  async calibrate() {
    const samples: ClockSample[] = []

    try {
      for (let i = 0; i < SAMPLE_COUNT; i++) {
        samples.push(await takeSample())
      }
    } catch (error: unknown) {
      logger.warn(error)
    }

    if (!samples.length) {
      return
    }

    const { offsetMs, roundTripMs } = estimateClockOffset(samples)

    jamStore.state.clockOffsetMs = offsetMs
    jamStore.state.roundTripMs = roundTripMs
    calibratedAtMs = Date.now()
  },

  /** Device clocks barely move, and every estimate differs a little with the network's mood. */
  async calibrateIfStale() {
    if (Date.now() - calibratedAtMs >= CLOCK_RECALIBRATION_INTERVAL_MS) {
      await this.calibrate()
    }
  },
}
