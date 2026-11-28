import { describe, expect, it, vi } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { playableStore } from '@/stores/playableStore'
import { jamSongBuffer, MAX_BUFFERED_SONG_BYTES } from '@/jam/services/jamSongBuffer'

describe('jamSongBuffer', () => {
  let songs: Playable[]

  const h = createHarness({
    beforeEach: () => {
      jamSongBuffer.clear()
      songs = h.factory('song').make(3)
      h.mock(playableStore, 'resolveSourceUrl').mockResolvedValue('http://test/play/signed')
      h.mock(URL, 'createObjectURL').mockReturnValue('blob:buffered')
      h.mock(URL, 'revokeObjectURL')
    },
    afterEach: () => vi.unstubAllGlobals(),
  })

  const stubDownload = (headers: Record<string, string> = {}, status = 200) => {
    const fetchMock = vi.fn().mockImplementation(async () => new Response('audio', { status, headers }))
    vi.stubGlobal('fetch', fetchMock)

    return fetchMock
  }

  it('downloads the upcoming song once', async () => {
    const fetchMock = stubDownload()

    await jamSongBuffer.keep(songs[0], songs[1])
    await jamSongBuffer.keep(songs[0], songs[1])

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(jamSongBuffer.urlFor(songs[1].id)).toBe('blob:buffered')
  })

  it('keeps the song that went from upcoming to playing, and lets go of older ones', async () => {
    stubDownload()
    await jamSongBuffer.keep(songs[0], songs[1])

    await jamSongBuffer.keep(songs[1], songs[2])

    expect(jamSongBuffer.urlFor(songs[1].id)).toBe('blob:buffered')

    await jamSongBuffer.keep(songs[2])

    expect(jamSongBuffer.urlFor(songs[1].id)).toBeNull()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:buffered')
  })

  it.each([
    ['too large to hold', { 'Content-Length': String(MAX_BUFFERED_SONG_BYTES + 1) }, 200],
    ['refused by the server', {}, 403],
  ])('leaves a song %s to stream', async (_, headers, status) => {
    stubDownload(headers as Record<string, string>, status)

    await jamSongBuffer.keep(songs[0], songs[1])

    expect(jamSongBuffer.urlFor(songs[1].id)).toBeNull()
  })

  it('drops a download that finishes after the song is no longer wanted', async () => {
    let finishDownload: (response: Response) => void = () => {}
    vi.stubGlobal('fetch', () => new Promise<Response>(resolve => (finishDownload = resolve)))

    const downloading = jamSongBuffer.keep(songs[0], songs[1])
    await h.tick()
    jamSongBuffer.clear()
    finishDownload(new Response('audio'))
    await downloading

    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })
})
