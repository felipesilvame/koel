import type { JamSession } from '@/jam/types'

/**
 * Koel's endpoints that the Jam answers for anonymous guests at the same path under `jam/{session}/`,
 * limited to the songs it plays, their artists and albums, and the host's public radio stations. An
 * artist's or album's songs are only the ones the Jam queued.
 */
const JAM_SCOPED_ENDPOINTS = [
  /^songs\/[^/?]+\/play-url(\?|$)/,
  /^(artists|albums)\/[^/?]+(\/information)?$/,
  /^(artists|albums)\/[^/?]+\/songs$/,
  /^radio\/stations(\?|$)/,
  /^radio\/stations\/[^/?]+\/(stream-url|now-playing)$/,
]

export const scopeEndpointToJam = (endpoint: string, sessionId: JamSession['id']) =>
  JAM_SCOPED_ENDPOINTS.some(pattern => pattern.test(endpoint)) ? `jam/${sessionId}/${endpoint}` : endpoint
