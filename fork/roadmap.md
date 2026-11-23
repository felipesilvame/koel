# Development Roadmap: Koel Custom (Jam + Audio Features)

Status on the production server as of 2026-11-21. `[x]` means done, `[ ]` means still to do.

## Phase 1: Environment and fork base

### 1.1 Repository

- [x] `origin` points at the fork (`felipesilvame/koel`) and `upstream` at `koel/koel`.
- [ ] Run `git fetch upstream`. It has never been fetched.
- [ ] Create the main development branch, `feat/custom-koel`.

### 1.2 Server infrastructure (Ubuntu Server 26.04.1)

- [x] Nginx with `X-Accel-Redirect` (`/media/` → `/home/media/library/`).
- [x] PHP 8.5 FPM with `pdo_sqlite`, MariaDB 11.8 and Redis.
- [x] FFmpeg is installed at `/usr/bin/ffmpeg`. `FFMPEG_PATH` is empty in `.env`, so Koel looks for ffmpeg itself (`find_ffmpeg_path()`).
- [x] Supervisor runs the queue worker (`koel-worker`).
- [x] Reverb and the frontend clients are installed (`laravel/reverb`, `laravel-echo`, `pusher-js`). Nginx already proxies `/app` to `127.0.0.1:8081`.
- [ ] Configure Reverb: set `BROADCAST_CONNECTION=reverb` and the `REVERB_*` variables. Reverb listens on port 8080 by default, so either set `REVERB_SERVER_PORT=8081` to match nginx or change nginx.
- [ ] Add a Supervisor program for `php artisan reverb:start --port=8081`.
- [ ] Make sure WebSocket upgrades reach Reverb. Nginx on this server only listens on port 80, so TLS for the public HTTPS URL ends somewhere else, and that layer must pass the upgrades through too.

### 1.3 Baseline check

- [x] The initial scan (`php artisan koel:scan`) of the Lidarr-managed library is done: 1,509 songs.
- [ ] Check that the files carry ISRC tags. Koel doesn't store ISRCs today.
- [ ] Check FLAC and MP3 playback, and transcoding.

## Phase 2: ETL pipeline and Audio Features backend

### 2.1 Python ETL (preparing the dataset)

On hold: the dump is not available, and the local worker (2.3) covers the whole library without it.

- [ ] Decompress and join `spotify_clean.sqlite3.zst` and `spotify_clean_audio_features.sqlite3.zst`. `zstd` and `python3` are installed.
- [ ] Build a compact `spotify_lookup.sqlite3`, indexed on `isrc` and on `(normalized_artist, normalized_title, duration_ms)`.
- [ ] *(Optional)* Write a Python CLI that embeds `TXXX`/Vorbis tags directly into the FLAC and MP3 files. It needs `mutagen`, which is not installed yet.

### 2.2 Schema and models (`app/AudioFeatures`)

- [x] Add a `create_song_audio_features_table` migration and a `SongAudioFeature` model, plus `audio_feature_analyses` for the worker's progress. *(Written 2026-11-23, not yet run on the server.)*
- [x] Add a `HasAudioFeatures` trait to `App\Models\Song`, and an API endpoint that returns a song's features.

### 2.3 Ingestion and sync

- [x] Write the analyzer (`scripts/analyze_track.py`, Essentia), the script that provisions it, and the Supervisor program of its worker.
- [x] Queue new songs, and the backlog after each scan. `koel:analyze-missing-features` does it on demand, and admins can re-analyze a song from the UI.
- [x] Broadcast `SongAudioFeaturesAnalyzed` when an analysis ends.
- [ ] Install the analyzer and its worker on the server, and analyze the library.
- [ ] On hold with the dump: read the acoustic tags during `koel:scan`. Tag parsing lives in `App\Values\Scanning\ScanInformation::fromGetId3Info()`.
- [ ] On hold with the dump: write `php artisan koel:sync-audio-features`, with batched upserts.

### 2.4 Smart playlists

- [x] Register the numeric fields (`energy`, `danceability`, `valence`, `tempo`, `acousticness`) in `App\Enums\SmartPlaylistModel` and in the frontend's `config/smart-playlist/models.ts`.

## Phase 3: Real-time backend (Jam sessions)

### 3.1 Data model and Redis

- [x] Add a `create_jam_sessions_table` migration with `id`, `uuid`, `host_id`, `name`, `is_active`, `allow_guest_queue` and timestamps. It also has the join `code` and `allow_guest_control`, and a second migration adds the `jam_participants` membership table. *(Written 2026-11-21, not yet run on the server.)*
- [x] Define the temporary state in Redis: `jam:session:{uuid}:state` and `jam:session:{uuid}:queue`.

### 3.2 API and channel authorization

- [x] Build the session API: create, join with a code, leave (with an optional host handover), update settings, remove a participant, close. It lives in several small controllers under `app/Jam/Http/Controllers`, not a single `JamSessionController`.
- [x] Add a presence channel, `jam.{uuid}`. Session members are authorized through the existing `api/broadcasting/auth` endpoint, which Sanctum protects.

### 3.2b Anonymous guests

- [x] Add a `create_jam_anonymous_guests_table` migration and the `allow_anonymous_guests` setting on `jam_sessions`. *(Written 2026-11-21, not yet run on the server.)*
- [x] Let people without an account join with the code and a name (`POST /api/jam/guests`), with a guest-only Sanctum guard and token ability, and 403 rather than 401 from Koel's own routes.
- [x] Scope what guests can reach to the Jam: its queue, its songs' artists and albums, signed streams, the presence channel, and the host's public radio stations.
- [x] Let the host remove a guest, or turn anonymous guests off for the Jam.

### 3.2c Static Jams

- [x] Add the `static_jams` table, `jam_sessions.static_jam_id`, and the `can_create_static_jams` and `max_static_jams` columns of `users`. *(Written 2026-11-22, not yet run on the server.)*
- [x] Build the API: users manage their own static Jams within their limit (`api/jam/static`), admins manage everyone's, list them all (`api/jam/admin/static`) and decide who may have them (`api/jam/admin/users/{user}/static-quota`).
- [x] Keep rooms open without their host: stand by or play on while empty, pick up for the next listener, and give hosting back to the owner.
- [x] Drop listeners who vanished without leaving, whenever someone comes by the room.
- [x] Serve link previews with the room's own name, description and image from `/jam/s/{code}`.

### 3.3 Broadcast events

- [x] Add the events `JamPlaybackSynced`, `JamQueueUpdated`, `JamSessionUpdated` (planned as `JamSettingsChanged`; it also carries host and membership changes) and `JamSessionClosed`.
- [x] Add a sync endpoint, `GET /api/jam/{uuid}/sync`, that returns the exact `server_time_ms` and the current state. `GET /api/jam/clock` returns just the server time, for estimating clock offsets.

## Phase 4: Vue 3 frontend and UI/UX

### 4.1 Audio Features UI

- [x] Add the acoustic fields to the smart playlist rule builder.
- [x] Show BPM, key/mode and mood/energy badges or meters in the song details panel. It's a tab in the side sheet, registered through `Filter.SIDE_SHEET_TABS` with `needsPlayingSong: true` (the hook the Jam tab added).

### 4.2 Jam UI and audio engine

- [x] Write `jamStore` in TypeScript. It holds the session state, the connected participants, the current user's role and the sync status. The shared queue is mirrored into Koel's own `queueStore`.
- [x] Build a playback interceptor. It wraps Koel's playback services (`services/playbackManager.ts`, `QueuePlaybackService`), catches local `play`, `pause`, `seek` and `ended` while a Jam is active, and sends them to the session API instead.
- [x] Keep remote actions from being sent back out. Done without an `isRemoteAction` flag: the Jam applies them to the raw player, past the interceptor (see [AGENTS.md](AGENTS.md), section 3).
- [x] Drift correction:
  - Estimate the clock offset between client and server (a simplified NTP).
  - For drift between 150 ms and 800 ms, adjust `audio.playbackRate` gently (for example 1.04× or 0.96×).
  - Above 800 ms, jump straight to the right position with `audio.currentTime`.
- [x] Turn off crossfade (`crossfadeService`) during a Jam, because it changes playback timing.
- [x] Build the session panel. It's a Jam screen (`/jam`, invite links at `/jam/join/{code}`) with live avatars, the code and a share-link button, host settings, and leave or hand-over controls, plus a sidebar entry. The quick chat is not built.
- [x] Shared queue view: Koel's own Queue screen shows and reorders the Jam queue. Voting is not built.
- [x] Add a sync status indicator to the footer player (`components/layout/app-footer/`).
- [x] Add a Jam tab to the side sheet, next to Lyrics, Artist and Album, with the same status dot as the player's indicator. Its panel holds the whole Jam, and on phones it opens full screen like the other tabs.
- [x] Leave the Jam when the page closes (a `keepalive` request on `pagehide`). When the host closes it, the Jam ends for everyone, after the browser's confirmation prompt.
- [x] Let guests without control pause or skip for themselves. They stop following the Jam, the indicator turns gray ("Not live"), and clicking it syncs them again.
- [x] Give anonymous guests a limited interface: a join form on the login screen and on invite links, the Jam, a read-only queue, radio, the visualizer, the side sheet's panels, local preferences, and a player that only pauses (listening on their own) or plays (catching up with the Jam).

- [x] Static Jams: a manager in the account settings and on the Jam screen, a panel for admins in the server settings, the permission and limit in the user editor, the room's branding in the Jam screen, the side panel and the guests' screens, and a room theme that is put back on leaving.

### 4.3 Visual redesign

- [ ] Apply a custom color palette, typography and base layout with Tailwind CSS. Koel already has a theme system (`stores/themeStore.ts`, `App\Models\Theme`).

## Phase 5: QA, automation and deployment

### 5.1 Testing

- [ ] Concurrency: test 3+ clients at once in different browsers and on different networks, such as local Wi-Fi versus mobile data with transcoding. Include seeking within a transcoded stream.
- [ ] End to end: build a dynamic smart playlist, such as *energy > 0.8 AND BPM between 120 and 135*, then play it inside a Jam with several users.

### 5.2 Server automation

- [ ] Watch the media folder for music that Lidarr imports. Koel supports this natively: pipe `inotifywait` output into `php artisan koel:scan "<event> <path>"` (see `docs/usage/music-discovery.md`). Run it as a `systemd` service, followed by `koel:sync-audio-features`. `inotify-tools` is not installed yet.
- [ ] Write up a deploy script (`deploy.sh`) that does the following:
  1. Pull the latest code.
  2. Run `composer install --no-dev`.
  3. Run the migrations.
  4. Build the assets with `pnpm build`.
  5. Restart the Koel Supervisor programs without downtime.
