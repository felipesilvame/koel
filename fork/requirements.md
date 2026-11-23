# Software Requirements Specification

**Project:** Koel Custom Edition: the "Jam" and "Audio Features" modules
**Deployment:** Ubuntu Server 26.04 LTS, self-hosted
**Base stack:** PHP 8.3+ (8.5 on the server) and Laravel 13; Vue 3, TypeScript and Tailwind CSS 4; MariaDB 11.8; Redis; Laravel Reverb; FFmpeg; Nginx; SQLite 3 for the offline lookup index

## 1. Purpose and scope

This fork extends Koel with three things:

1. A custom frontend.
2. **Jam**: real-time collaborative listening rooms. Several users signed in to this instance play music in sync and manage a shared queue, with low latency.
3. **Audio Features**: native acoustic enrichment of the library. A background worker measures the songs. The offline Anna's Archive dataset (`annas_archive_spotify_2025_07_metadata`), which was to provide the data, is not available.

## 2. Functional requirements

### 2.1 Jam sessions

- **FR-JAM-01 Create a session.** Any signed-in user can start a Jam and becomes its *host*. The session gets a unique UUID and an invitation link and code.
- **FR-JAM-02 Join and presence.** Other signed-in users join with the code or link. A presence channel keeps the list of connected participants (avatars and names) up to date in real time.
- **FR-JAM-03 Roles and permissions.**
  - *Host:* full control of playback (`play`, `pause`, `seek`, `next`, `prev`). The host can also remove participants, close the session, and change its settings.
  - *Guest:* listens. A guest can suggest or add songs to the queue when the session has `allow_guest_queue` turned on. If the host turns on full collaborative mode, guests can also control playback.
  - These are Jam participant roles. They are unrelated to Koel's account roles (`App\Enums\Acl\Role`), even though that enum also has a `GUEST`.
- **FR-JAM-04 Hand over or close.** When the host leaves, they can make another active participant the host, or end the session for everyone.
- **FR-JAM-05 State sync.** When an authorized user takes a playback action, every connected client reflects it in under 500 ms.
- **FR-JAM-06 Shared queue.** The session has its own queue, separate from each user's local queue. When users leave the Jam, their previous local playback state comes back.
- **FR-JAM-07 Latency compensation and drift correction.** Each client works out the exact playback position, using the server timestamp to make up for network delay. During playback it corrects gradual drift without audible jumps.
- **FR-JAM-08 Library access.** Every participant must be able to stream every song in the session queue. On the Community edition every user can access every song (`SongPolicy::access`), so today no extra rule is needed. If Koel Plus is ever activated, the queue must only accept songs that all participants can access.
- **FR-JAM-09 Anonymous guests.** People without an account can join a Jam from the login screen or an invite link, with the code and a name. They only listen live: pausing makes them listen on their own, and playing catches up with the Jam again. They can't skip, seek or change the queue. They can view the queue, use the visualizer, see the lyrics, artist, album and Jam panels, tune in to the host's public radio stations, and change preferences kept on their device. They can't browse the library. The host can remove them, or turn anonymous guests off for the Jam, which also sends away the ones listening.
- **FR-JAM-10 Static Jams.** Users whom an admin allows it can have permanent rooms, up to a limit the admin sets (one by default). Admins can have any number, and manage everyone's. A room keeps its link, stays open when its owner leaves, and gives hosting back when they return. It pauses when everyone has left, or plays on, as its settings say. It can have its own theme, description, logo and link preview image. Taking the permission back, or lowering the limit, leaves rooms open but blocks new ones. Without the permission, owners can only delete their rooms, not edit them.

### 2.2 Audio Features

- **FR-AF-01 Acoustic schema.** Each track can have one row of acoustic metrics in `song_audio_features`, one-to-one with `songs`. The row holds its `source`, when it was analyzed, `danceability`, `energy`, `valence`, `tempo` (BPM), `acousticness`, `instrumentalness`, `liveness`, `speechiness`, `loudness`, `key` and `mode`.
- **FR-AF-02 Read tags during scans.** *(On hold with the dataset.)* `koel:scan` reads the standard tags (`TBPM`/`BPM`, `TKEY`/`INITIALKEY`). It also reads custom frames written into the audio files beforehand, such as `SPOTIFY_ENERGY`, `SPOTIFY_DANCEABILITY` and `SPOTIFY_VALENCE`.
- **FR-AF-03 Offline batch sync.** *(On hold with the dataset.)* An Artisan command, `koel:sync-audio-features`, matches the songs already in Koel against a SQLite 3 index built from Anna's Archive. It matches on **ISRC** first, then falls back to normalized `artist + title + duration`.
- **FR-AF-04 Acoustic smart playlists.** Smart playlist rules support numeric operators (`is greater than`, `is less than`, `is between`) on `energy`, `danceability`, `valence`, `tempo` and `acousticness`. Koel's rule engine already has these operators (`App\Enums\SmartPlaylistOperator`), so only the new fields need adding.
- **FR-AF-05 Show it in the UI.** The song details panel shows BPM, musical key (key and mode), and bars or badges for energy and mood (valence).
- **FR-AF-06 Local analysis.** A queue worker of its own measures songs without metrics from their audio files, as they are added and after each scan, without delaying Koel's other jobs. Listeners see the result without reloading, and whether an analysis is under way or failed. Admins can have a song analyzed again.

### 2.3 Interface customization

- **FR-UI-01 Visual identity.** Redesign Koel's interface while staying compatible with its REST API. The redesign adds three things:
  - a side panel for the active Jam;
  - quick invite controls;
  - a sync indicator showing latency and status.
- **FR-UI-02 Keep native features.** Keep all of Koel's own features: metadata indexing, search, playlists, and adaptive or transcoded streaming through FFmpeg.

## 3. Non-functional requirements

- **NFR-01 Streaming performance.** Nginx serves static audio files through `X-Accel-Redirect`, so PHP-FPM processes are not tied up. *(Already in place on the server.)*
- **NFR-02 Low real-time latency.** Two-way communication runs over WebSockets with **Laravel Reverb**. Session state lives in **Redis**, which avoids frequent writes to disk or to the relational database.
- **NFR-03 Disconnection tolerance.** If a participant briefly loses the network, the WebSocket client reconnects on its own. It then asks for the current session state (`sync-state`) and resumes at the exact second.
- **NFR-04 Efficient offline lookups.** The Anna's Archive dataset covers about 256M tracks. Lookups run on a compact SQLite 3 index keyed by `isrc` and by a normalized hash, so they don't overload disk I/O on the server.
- **NFR-05 Fork maintainability.** New backend code stays in `app/Jam` and `app/AudioFeatures`. Edits to upstream files are kept small and listed, so later `git merge` runs from upstream stay easy. See [AGENTS.md](AGENTS.md).
