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

let resolveCommands: (() => JamPlaybackCommands) | null = null

/**
 * A guest who detached plays on their own, so their commands pass straight through, except for anonymous
 * guests: playing is how they get back in step.
 */
const interceptsCommands = () => jamStore.active && (!jamStore.state.detached || jamStore.isAnonymousGuest)

const isIntercepted = (commands: JamPlaybackCommands, property: string | symbol): property is InterceptedMethod =>
  typeof property === 'string' && Object.hasOwn(commands, property)

/**
 * The queue player as the rest of the app sees it during a Jam: what someone asks of it goes through the Jam's
 * commands instead. The Jam itself drives `localPlayer` directly, past this proxy, so applying a change that
 * came from the Jam never sends it back.
 */
export const jamPlayback = new Proxy(localPlayer, {
  get(target, property, receiver) {
    const commands = resolveCommands?.()

    if (commands && interceptsCommands() && isIntercepted(commands, property)) {
      return commands[property]
    }

    return Reflect.get(target, property, receiver)
  },
})

/**
 * @param resolve Picks the commands for whoever is listening, as they differ for anonymous guests
 */
export const useJamPlaybackCommands = (resolve: () => JamPlaybackCommands) => {
  resolveCommands = resolve
}

/**
 * Lock-screen and headphone buttons call whichever player set them up last, and `localPlayer` takes them
 * over each time it starts a song.
 */
export const routeMediaKeysThroughJam = () => jamPlayback.activate(localPlayer.media)
