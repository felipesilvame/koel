import { playableStore } from '@/stores/playableStore'
import { logger } from '@/utils/logger'

/** Songs are held in memory, so very large files are left to stream. */
export const MAX_BUFFERED_SONG_BYTES = 80 * 1_024 * 1_024

interface BufferedSong {
  download: AbortController
  url: string | null
}

const songs = new Map<Playable['id'], BufferedSong>()

const discard = (songId: Playable['id']) => {
  const { download, url } = songs.get(songId)!

  download.abort()
  url && URL.revokeObjectURL(url)
  songs.delete(songId)
}

const download = async (playable: Playable, buffered: BufferedSong) => {
  const sourceUrl = await playableStore.resolveSourceUrl(playable)
  const response = await fetch(sourceUrl, { signal: buffered.download.signal })

  if (!response.ok || Number(response.headers.get('Content-Length')) > MAX_BUFFERED_SONG_BYTES) {
    buffered.download.abort()
    return
  }

  const file = await response.blob()

  if (!buffered.download.signal.aborted) {
    buffered.url = URL.createObjectURL(file)
  }
}

/**
 * Browsers decide how far ahead they stream, and give apps no say in it. To ride out a patchy connection,
 * the song coming up is downloaded whole, and then plays from memory.
 */
export const jamSongBuffer = {
  urlFor(songId: Playable['id']) {
    return songs.get(songId)?.url ?? null
  },

  /**
   * Download the upcoming song, letting go of every song but it and the playing one. A download that fails
   * isn't tried again: the song streams as usual.
   */
  async keep(playing: Playable, upcoming?: Playable) {
    const wantedIds = [playing.id, upcoming?.id]
    ;[...songs.keys()].filter(songId => !wantedIds.includes(songId)).forEach(discard)

    if (!upcoming || songs.has(upcoming.id)) {
      return
    }

    const buffered: BufferedSong = { download: new AbortController(), url: null }
    songs.set(upcoming.id, buffered)

    try {
      await download(upcoming, buffered)
    } catch (error: unknown) {
      buffered.download.signal.aborted || logger.warn(error)
    }
  },

  clear() {
    ;[...songs.keys()].forEach(discard)
  },
}
