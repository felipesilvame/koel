import type { broadcastSubscriber } from '@/services/broadcastSubscriber'
import { audioFeatureStore } from '@/audio-features/stores/audioFeatureStore'
import type { SongAudioFeatures } from '@/audio-features/types'

type Echo = NonNullable<typeof broadcastSubscriber.echo>

export const audioFeaturesChannel = {
  listen: (echo: Echo) =>
    echo
      .private('audio-features')
      .listen('.song.audio-features-analyzed', (event: SongAudioFeatures) => audioFeatureStore.sync(event)),
}
