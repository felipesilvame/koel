# Development Roadmap: Koel Custom (Jam + Audio Features)

Status on the production server as of 2026-11-19. `[x]` means done, `[ ]` means still to do.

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

- [ ] Decompress and join `spotify_clean.sqlite3.zst` and `spotify_clean_audio_features.sqlite3.zst`. `zstd` and `python3` are installed.
- [ ] Build a compact `spotify_lookup.sqlite3`, indexed on `isrc` and on `(normalized_artist, normalized_title, duration_ms)`.
- [ ] *(Optional)* Write a Python CLI that embeds `TXXX`/Vorbis tags directly into the FLAC and MP3 files. It needs `mutagen`, which is not installed yet.

### 2.2 Schema and models (`app/AudioFeatures`)

- [ ] Add a `create_song_audio_features_table` migration and a `SongAudioFeature` model.
- [ ] Add a `HasAudioFeatures` trait to `App\Models\Song`, and an API endpoint that returns a song's features.

### 2.3 Ingestion and sync

- [ ] Read the acoustic tags during `koel:scan`. Tag parsing lives in `App\Values\Scanning\ScanInformation::fromGetId3Info()`.
- [ ] Write `php artisan koel:sync-audio-features`, with batched upserts.

### 2.4 Smart playlists

- [ ] Register the numeric fields (`energy`, `danceability`, `valence`, `tempo`, `acousticness`) in `App\Enums\SmartPlaylistModel` and in the frontend's `config/smart-playlist/models.ts`.

## Phase 3: Real-time backend (Jam sessions)

### 3.1 Data model and Redis

- [ ] Add a `create_jam_sessions_table` migration with `id`, `uuid`, `host_id`, `name`, `is_active`, `allow_guest_queue` and timestamps.
- [ ] Define the temporary state in Redis: `jam:session:{uuid}:state` and `jam:session:{uuid}:queue`.

### 3.2 API and channel authorization

- [ ] Build `JamSessionController`: create, join, leave, update permissions, close.
- [ ] Add a presence channel, `jam.{uuid}`. Session members are authorized through the existing `api/broadcasting/auth` endpoint, which Sanctum protects.

### 3.3 Broadcast events

- [ ] Add the events `JamPlaybackSynced`, `JamQueueUpdated`, `JamSettingsChanged` and `JamSessionClosed`.
- [ ] Add a sync endpoint, `GET /api/jam/{uuid}/sync`, that returns the exact `server_time_ms` and the current state.

## Phase 4: Vue 3 frontend and UI/UX

### 4.1 Audio Features UI

- [ ] Add the acoustic fields to the smart playlist rule builder.
- [ ] Show BPM, key/mode and mood/energy badges or meters in the song details panel. This would be a new tab in the side sheet (`components/layout/main-wrapper/side-sheet/SideSheet.vue`).

### 4.2 Jam UI and audio engine

- [ ] Write `jamStore` in TypeScript. It holds the session state, the connected participants, the current user's role and the shared queue.
- [ ] Build a playback interceptor. It wraps Koel's playback services (`services/playbackManager.ts`, `QueuePlaybackService`), catches local `play`, `pause`, `seek` and `ended` while a Jam is active, and sends them to the session API instead.
- [ ] Mark actions that arrive over the WebSocket with an `isRemoteAction` flag, so they aren't sent back out and don't cause loops.
- [ ] Drift correction:
  - Estimate the clock offset between client and server (a simplified NTP).
  - For drift between 150 ms and 800 ms, adjust `audio.playbackRate` gently (for example 1.04× or 0.96×).
  - Above 800 ms, jump straight to the right position with `audio.currentTime`.
- [ ] Turn off crossfade (`crossfadeService`) during a Jam, because it changes playback timing.
- [ ] Build `JamDrawer`, the session side panel. It shows live avatars and a share-link button, plus an optional quick chat.
- [ ] Build `JamQueueView`, for reordering or voting on songs in the shared queue.
- [ ] Add a sync status indicator to the footer player (`components/layout/app-footer/`).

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
