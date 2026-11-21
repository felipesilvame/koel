import type { QueuePlaybackService } from '@/services/QueuePlaybackService'
import { playbackService as localPlayer } from '@/services/QueuePlaybackService'
import { jamStore } from '@/jam/stores/jamStore'

type InterceptedMethod =
  | 'play'
  | 'queueAndPlay'
  | 'pause'
  | 'resume'
  | 'stop'
  | 'playNext'
  | 'playPrev'
  | 'seekTo'
  | 'fastSeek'
  | 'forward'
  | 'rewind'

export type JamPlaybackCommands = {
  [Method in InterceptedMethod]: (...args: Parameters<QueuePlaybackService[Method]>) => Promise<void> | void
}

let jamCommands: JamPlaybackCommands | null = null

const isIntercepted = (property: string | symbol): property is InterceptedMethod =>
  jamCommands !== null && typeof property === 'string' && Object.hasOwn(jamCommands, property)

/**
 * The queue player as the rest of the app sees it during a Jam: what someone asks of it goes through the Jam's
 * commands instead. The Jam itself drives `localPlayer` directly, past this proxy, so applying a change that
 * came from the Jam never sends it back. Once a guest detaches, everything passes straight through.
 */
export const jamPlayback = new Proxy(localPlayer, {
  get(target, property, receiver) {
    if (jamStore.active && !jamStore.state.detached && isIntercepted(property)) {
      return jamCommands![property]
    }

    return Reflect.get(target, property, receiver)
  },
})

export const useJamPlaybackCommands = (commands: JamPlaybackCommands) => {
  jamCommands = commands
}

/**
 * Lock-screen and headphone buttons call whichever player set them up last, and `localPlayer` takes them
 * over each time it starts a song.
 */
export const routeMediaKeysThroughJam = () => jamPlayback.activate(localPlayer.media)
