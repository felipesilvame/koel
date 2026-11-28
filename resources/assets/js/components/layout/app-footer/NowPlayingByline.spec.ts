import { screen } from '@testing-library/vue'
import { ref } from 'vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { CurrentStreamableKey } from '@/config/symbols'
import { radioStationStore } from '@/stores/radioStationStore'
import Router from '@/router'
import Component from './NowPlayingByline.vue'

describe('nowPlayingByline.vue', () => {
  const h = createHarness({
    beforeEach: () => {
      radioStationStore.nowPlaying.value = null
    },
  })

  const renderComponent = (streamable?: Streamable) =>
    h.render(Component, {
      global: {
        provide: {
          [<symbol>CurrentStreamableKey]: ref(streamable),
        },
      },
    })

  it('shows nothing without a current streamable', () => {
    const { container } = renderComponent()

    expect(container.querySelector('p')).toBeNull()
  })

  it('links a song to its artist and album, then names its year', () => {
    const song = h.factory('song').make({ artist_name: 'ANOTR', album_name: 'Talk To You', year: 2026 })

    renderComponent(song)

    expect(screen.getByRole('link', { name: 'ANOTR' }).getAttribute('href')).toBe(
      Router.url('artists.show', { id: song.artist_id }),
    )

    expect(screen.getByRole('link', { name: 'Talk To You' }).getAttribute('href')).toBe(
      Router.url('albums.show', { id: song.album_id }),
    )

    screen.getByText('2026')
  })

  it('leaves out the year of a song that has none', () => {
    renderComponent(h.factory('song').make({ artist_name: 'ANOTR', album_name: 'Talk To You', year: null }))

    expect(screen.getAllByText('•')).toHaveLength(1)
  })

  it('links an episode to its podcast, then names its author', () => {
    const episode = h.factory('episode').make({ podcast_title: 'Song Exploder', podcast_author: 'Hrishikesh Hirway' })

    renderComponent(episode)

    expect(screen.getByRole('link', { name: 'Song Exploder' }).getAttribute('href')).toBe(
      Router.url('podcasts.show', { id: episode.podcast_id }),
    )

    screen.getByText('Hrishikesh Hirway')
  })

  it('shows what a radio station is playing', () => {
    radioStationStore.nowPlaying.value = 'Led Zeppelin - Stairway to Heaven'

    renderComponent(h.factory('radio-station').make({ description: 'The best classic rock hits' }))

    screen.getByText('Led Zeppelin - Stairway to Heaven')
    expect(screen.queryByText('The best classic rock hits')).toBeNull()
  })

  it('describes a radio station when it does not say what is playing', () => {
    renderComponent(h.factory('radio-station').make({ description: 'The best classic rock hits' }))

    screen.getByText('The best classic rock hits')
  })
})
