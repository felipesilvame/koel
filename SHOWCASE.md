# Showcase

A tour of this fork of [Koel](https://koel.dev): its own player, **Jam** (listening together, in sync), **Audio Features** (acoustic metrics measured from the files) and the translated interface.

Every screenshot is the real frontend running against **mocked data**. The artists, albums, songs, lyrics and people are invented, the covers are generated, and the audio is synthesized. No server, database or music library is involved. [How they are made](#how-the-screenshots-are-made) is at the end.

## Library

The home screen, with a song playing in the mini player at the bottom.

![Home screen](showcase/home.png)

| Albums | An artist, newest albums first |
| --- | --- |
| ![Albums](showcase/albums.png) | ![Artist page](showcase/artist.png) |

| All songs | Listening statistics |
| --- | --- |
| ![All songs](showcase/songs.png) | ![Statistics](showcase/statistics.png) |

An album, with synced lyrics following the song in the side sheet.

![Album page with lyrics](showcase/album-with-lyrics.png)

## Player

Clicking the mini player opens the full player. Its tabs hold the lyrics, the artist and album, the Jam, the acoustic metrics, the visualizer and the queue.

![Full player](showcase/full-player.png)

| Lyrics | Queue |
| --- | --- |
| ![Lyrics in the full player](showcase/full-player-lyrics.png) | ![Queue in the full player](showcase/full-player-queue.png) |

| Visualizer | Audio features |
| --- | --- |
| ![Visualizer in the full player](showcase/full-player-visualizer.png) | ![Audio features in the full player](showcase/full-player-audio-features.png) |

## Audio Features

A background worker measures each song's tempo, key, loudness, energy, mood and more from its audio file. The metrics show next to the playing song.

![Audio features in the side sheet](showcase/audio-features-side-sheet.png)

Smart playlists can filter on them. This one keeps the fast, loud and happy songs.

![Smart playlist rules on acoustic metrics](showcase/smart-playlist-rules.png)

## Jam

A Jam is one queue and one playback position, shared by everyone in it. The host shares a code or a link, decides what guests may do, and sees who is connected. The indicator in the player shows how far this device is from the Jam.

![Hosting a Jam](showcase/jam-host.png)

| The shared queue | The Jam tab of the full player |
| --- | --- |
| ![Shared queue](showcase/jam-shared-queue.png) | ![Jam tab in the full player](showcase/jam-full-player.png) |

### Static Jams

A static Jam is a permanent room: its link, name, logo and theme stay, whoever is in it.

![Static Jams in the settings](showcase/static-jams.png)

### Guests without an account

Anyone with the link can listen along under a name of their choice. They get an interface of their own, in the room's theme, limited to what the Jam plays.

| Joining | Listening |
| --- | --- |
| ![Guest join form](showcase/guest-join.png) | ![Guest view of the Jam](showcase/guest-jam.png) |

![Guest view of the queue](showcase/guest-queue.png)

## Languages

The interface comes in English, Spanish, Chinese, Portuguese, French, Italian and German. Each user picks theirs in the preferences.

| Home, in Spanish | Preferences, in Spanish |
| --- | --- |
| ![Home in Spanish](showcase/spanish-home.png) | ![Preferences in Spanish](showcase/spanish-preferences.png) |

## On a phone

| Home | Full player | Lyrics |
| --- | --- | --- |
| ![Home on a phone](showcase/phone-home.png) | ![Full player on a phone](showcase/phone-full-player.png) | ![Lyrics on a phone](showcase/phone-lyrics.png) |

| Joining a Jam as a guest | Listening as a guest |
| --- | --- |
| ![Guest join form on a phone](showcase/phone-guest-join.png) | ![Guest view on a phone](showcase/phone-guest-jam.png) |

## How the screenshots are made

`scripts/showcase/capture.mjs` opens the built frontend (`public/build`) in headless Chromium and answers every request itself, so nothing reaches a Koel server:

| File | What it does |
| --- | --- |
| `scripts/showcase/library.mjs` | The made-up library: artists, albums, songs, playlists, people, lyrics and acoustic metrics |
| `scripts/showcase/scenarios.mjs` | What the server holds in each session: a personal queue, a hosted Jam, a static Jam's room |
| `scripts/showcase/mockApi.mjs` | Answers Koel's API from the library |
| `scripts/showcase/artwork.mjs` | Draws covers, artist pictures and avatars as SVG |
| `scripts/showcase/audio.mjs` | Synthesizes the audio and the seek bar's waveform |
| `scripts/showcase/stage.mjs` | Serves the page, assets, API, artwork, audio and a stand-in WebSocket server to the browser |
| `scripts/showcase/capture.mjs` | The list of shots, and the steps that lead to each |

To take them again after a change to the interface:

```bash
pnpm build

# Playwright is not a dependency of the project. Install it anywhere, once:
npm install --prefix ~/.cache/koel-showcase playwright
~/.cache/koel-showcase/node_modules/.bin/playwright install chromium

PLAYWRIGHT_MODULE=~/.cache/koel-showcase/node_modules/playwright/index.mjs node scripts/showcase/capture.mjs
```

`--only <name>` takes a single shot, and `--out <dir>` writes somewhere other than `showcase/`. The script lists any request the mock doesn't answer and any error the page logs.
