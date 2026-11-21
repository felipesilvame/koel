import { describe, expect, it } from 'vite-plus/test'
import { scopeEndpointToJam } from '@/jam/utils/jamScopedEndpoint'

describe('scopeEndpointToJam', () => {
  it.each([
    'songs/0b9f2c4e-1111-4a8e-9c3d-2f6e8a7b5c4d/play-url',
    'songs/0b9f2c4e-1111-4a8e-9c3d-2f6e8a7b5c4d/play-url?transcode=1',
    'artists/123',
    'artists/123/information',
    'artists/123/songs',
    'albums/456',
    'albums/456/information',
    'albums/456/songs',
    'radio/stations?favorites_only=false',
    'radio/stations/789/stream-url',
    'radio/stations/789/now-playing',
  ])('lets the Jam answer %s', endpoint => {
    expect(scopeEndpointToJam(endpoint, 'session-id')).toBe(`jam/session-id/${endpoint}`)
  })

  it.each(['songs', 'artists/123/events', 'albums/456/thumbnail', 'data', 'jam/session-id/sync', 'favorites/toggle'])(
    'leaves %s alone',
    endpoint => {
      expect(scopeEndpointToJam(endpoint, 'session-id')).toBe(endpoint)
    },
  )
})
