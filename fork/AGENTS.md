# Fork Rules: Koel Custom Edition

These rules cover fork code. They sit on top of the root `AGENTS.md`: every root rule still applies, and when the two conflict, the root wins. This file adds the fork's layout and its architecture decisions.

## 1. Overview

- **Base:** a fork of Koel v9.15.0. `origin` is `felipesilvame/koel` and `upstream` is `koel/koel`. The development branch is `feat/custom-koel`.
- **Goals:**
  - a custom web UI;
  - **Jam**, synchronized listening for several users at once;
  - **Audio Features**, acoustic metrics from the Anna's Archive Spotify dump.
- **Specs:** [requirements.md](requirements.md), [roadmap.md](roadmap.md) and [rfc-audio-features.md](rfc-audio-features.md).
- **Server:** Ubuntu Server 26.04 LTS. `/var/www/koel` is the **live production install**. Confirm before running migrations or destructive Artisan commands, and before restarting services.
- **Backend stack:**
  - PHP 8.5 runs on the server, but composer pins the platform to 8.3, so write 8.3-compatible code.
  - Laravel 13 with Sanctum (auth) and Reverb (WebSockets).
  - Redis holds the cache, queue, sessions and Jam state. MariaDB 11.8 is the database, and FFmpeg handles transcoding.
  - SQLite 3 serves offline queries against the Anna's Archive lookup index.
- **Frontend stack:** Vue 3 (Composition API), TypeScript, Tailwind CSS 4, Vite+ (`vp`), pnpm and Laravel Echo.
- **Infrastructure and ETL:** Nginx (`X-Accel-Redirect`), Supervisor, Lidarr (files and ISRCs), and Python 3 (`sqlite3`, `mutagen`, `zstandard`).

## 2. Isolation from upstream (critical)

Merging upstream never conflicts on new files, only on edits to upstream files. So:

1. **Backend modules.**
   - Jam code lives in `app/Jam/` (`App\Jam\…`) and Audio Features code in `app/AudioFeatures/` (`App\AudioFeatures\…`).
   - Inside a module, mirror the app's own layout: `Http/Controllers`, `Http/Requests`, `Http/Resources`, `Services`, `Repositories`, `Events`, `Values`, `Policies`, `Models`, `Console/Commands`.
   - Upstream's `app/Ai/` sets the precedent for a self-contained module.
2. **One service provider per module.**
   - `App\Jam\JamServiceProvider` and `App\AudioFeatures\AudioFeaturesServiceProvider`, registered in `bootstrap/providers.php`.
   - The provider loads the module's routes, broadcast channels and Artisan commands. Commands outside `app/Console/Commands` are not auto-discovered.
3. **Routes go in `routes/jam.php` and `routes/audio-features.php`.**
   - The provider loads them under the `api` prefix, with the `api` and `auth` middleware.
   - Don't name them `routes/api.*.php`: `RouteServiceProvider::loadVersionAwareRoutes()` treats `routes/api.<x>.php` as an API-version file, picked by the `X-Api-Version` header.
4. **Migrations and factories** go in the usual `database/migrations` and `database/factories`. They are new files, so merges are safe.
5. **Core models.**
   - Add behavior to `Song`, `Album` or `Artist` only when it is truly needed, and only through a trait.
   - Following the root rule, traits live in a `Concerns` folder next to the class that uses them, for example `App\Models\Concerns\HasAudioFeatures`. The edit to `Song.php` is then a single `use` line.
   - Don't add module relations to `Song::$with`, or every song query would load them.
6. **Frontend modules.**
   - Put them in `resources/assets/js/jam/` and `resources/assets/js/audio-features/`.
   - Plug them into the app through Koel's hook system, `@/hooks`: `doAction`, `applyFilters` and `addToHookSlot`. Hook names live in `@/config/hooks.ts` and in the `HookSlotNames` interface in `types.d.ts`.
   - Some hook points don't exist yet, such as playback events, the footer player and side sheet tabs. When one is needed, add a small hook to the upstream file. Keep the module's logic out of that file.
7. **Record every edit to an upstream file** in the table below, so merges know where to look.

### Upstream touchpoints

| File | Change | Module | Status |
| --- | --- | --- | --- |
| `AGENTS.md` | One line that imports this file | All | Done |
| `bootstrap/providers.php` | Register the module providers | Jam, AF | Planned |
| `app/Models/Song.php` | `use HasAudioFeatures;` | AF | Planned |
| `app/Enums/SmartPlaylistModel.php` | Acoustic fields | AF | Planned |
| `resources/assets/js/config/smart-playlist/models.ts` | Acoustic fields | AF | Planned |
| `app/Values/Scanning/ScanInformation.php`, `app/Services/Concerns/ScansAndStoresSong.php` | Read acoustic tags during scans | AF | Planned |
| `resources/assets/js/config/hooks.ts`, `resources/assets/js/registerHooks.ts`, playback services | Playback hooks and module registration | Jam | Planned |
| `side-sheet/SideSheet.vue`, `app-footer/` | Hook slots for the module's panels and the sync indicator | Jam, AF | Planned |
| `.env.example`, `docs/environment-variables.md` | New environment variables (kept in sync, per the root rule) | Jam, AF | Planned |

## 3. Jam architecture

- **Persistence versus temporary state.**
  - The relational database keeps only session metadata (`jam_sessions`: `uuid`, `host_id`, `name`, `is_active`, `allow_guest_queue`).
  - Redis keeps the changing playback state (`current_song_id`, `is_playing`, `position_ms`, `updated_at_server_ms`) and the ordered queue. The keys are `jam:session:{uuid}:state` and `jam:session:{uuid}:queue`.
  - Tests run with `CACHE_DRIVER=array` and no Redis, so put room state behind an injectable class that tests can back with the array store.
- **Time sync.**
  - The server is the only source of truth, and every playback event carries `server_timestamp_ms`.
  - When the local player changes because of an incoming WebSocket event, the frontend marks the change as remote (`isRemoteAction`). It then doesn't send that change back to the server, which avoids feedback loops.
- **Concurrency.** Any action that changes a session's state in Redis takes an atomic lock, `Cache::lock("jam:{$uuid}", 3)`. This stops two users who edit the queue at the same moment from overwriting each other.
- **Reuse what Koel already has.**
  - **Realtime connection.** `services/broadcastSubscriber.ts` already creates a Laravel Echo instance; join the presence channels on it. Channel auth goes through the existing `api/broadcasting/auth` route (Sanctum), and the frontend reads its Reverb connection details from `window.KOEL.reverb` (`resources/views/base.blade.php`).
  - **Remote control.** Koel's remote control (the `koel.{publicId}` channel, `services/socketService.ts`) is peer-to-peer client events. Jam is driven by the server, so don't build on it.
  - **Local queue.** Koel saves each user's queue on the server (`QueueState`, `api/queue/state`). Pause that saving while a Jam is active, so leaving the Jam brings back the previous queue.
  - **Roles.** Jam participant roles (host, guest) get their own enum. They are unrelated to Koel's account roles in `App\Enums\Acl\Role`, which also include a `GUEST`.

## 4. Audio Features architecture

- **Sources of truth.**
  - Lidarr owns file names, folders and ISRC tags.
  - The `annas_archive_spotify_2025_07_metadata` dump provides the acoustic metrics offline. It is made of `spotify_clean.sqlite3` and `spotify_clean_audio_features.sqlite3`, compacted into `spotify_lookup.sqlite3`.
- **Persistence.**
  - The `song_audio_features` table is one-to-one with `songs`. Its `song_id` is both the primary key and a `string(36)` foreign key to `songs.id`, with `cascadeOnDelete()`, like `genre_song`.
  - Koel doesn't store ISRCs, so the table keeps the `isrc` it matched on.
- **Two ingestion paths.**
  1. During `php artisan koel:scan`, read the custom tags. These are TXXX/Vorbis comments such as `SPOTIFY_ENERGY` and `SPOTIFY_DANCEABILITY`, plus `TBPM` and `TKEY`. Tag parsing happens in `App\Values\Scanning\ScanInformation::fromGetId3Info()`; there is no `MediaMetadataService`.
  2. Batch sync with `php artisan koel:sync-audio-features --db=/path/to/spotify_lookup.sqlite3`. It matches on ISRC, falling back to normalized `artist + title + duration`.
- **Smart playlists.** The numeric operators already exist (`SmartPlaylistOperator::IS_BETWEEN`, `IS_GREATER_THAN`, `IS_LESS_THAN`). Add the acoustic fields as new `SmartPlaylistModel` cases.
- **Loudness.** Spotify's `loudness` comes from the dataset. Koel separately measures its own loudness in `SongAnalysis` (`ANALYZE_AUDIO_ON_SCAN`). Don't merge the two.

## 5. Common commands

### Backend and services

- Dev environment: `composer dev`. Don't use `php artisan serve` or `npm run dev`; `pnpm dev` is disabled on purpose.
- WebSocket server: `php artisan reverb:start --port=8081 --debug`.
- Queue worker: `php artisan queue:work`. In production, Supervisor runs it as `koel-worker`.
- Scan the library: `php artisan koel:scan`.
- Sync acoustic metrics: `php artisan koel:sync-audio-features --db=/path/to/spotify_lookup.sqlite3`.
- Tests use PHPUnit, not Pest: `php artisan test --compact <file or --filter>`. On this server, first make sure `bootstrap/cache/config.php` doesn't exist. If config is cached, the tests run against the production database.
- Before opening a PR: `composer cs`, `composer lint` and `composer analyze`.

### Frontend

- Production build: `pnpm build`.
- Type check: `pnpm typecheck`.
- Format, lint and type check together: `vp check resources/assets`.
- Tests: `vp test`.

## 6. Code standards

These add to the root `AGENTS.md`; it wins on any conflict.

- **PHP / Laravel**
  - Add `declare(strict_types=1);` to every new file under `app/Jam/` and `app/AudioFeatures/`. This is a fork choice; upstream files don't use it.
  - Formatting is `mago format` (`composer cs:fix`), not PSR-12 tooling.
  - Validate all API input with Form Requests that use rule builders. Shape JSON responses with API Resources.
  - Value objects follow the root shape: a `final readonly` class with a private constructor and `::make()`. Don't create separate "DTO" classes.
  - Reads go through repositories and writes through services. Controllers stay thin.
  - In `koel:sync-audio-features`, read songs lazily and upsert in batches of 500–1000 rows, so queries against SQLite don't run out of memory.
  - Changes to a Jam session's Redis state take the atomic lock described in section 3.
- **TypeScript / Vue 3**
  - Every new component uses `<script setup lang="ts">`.
  - No `any`. Define explicit interfaces (`JamSession`, `JamPlaybackState`, `JamParticipant`, `AudioFeatures`) in each module's `types.ts`.
  - Style with Tailwind utility classes. Avoid custom global CSS, except for theme variables.
  - Follow `resources/assets/js/AGENTS.md`.

## 7. Infrastructure notes (Ubuntu Server)

- **Streaming.** Production audio streaming depends on Nginx's `X-Accel-Redirect` pointing at the protected music folder (`STREAMING_METHOD=x-accel-redirect`). Don't change how `app/Services/Streamer/` delivers audio files to plain PHP streaming.
- **SQLite.** `pdo_sqlite` is enabled on the server's PHP 8.5. The sync command needs it to read the Anna's Archive index.
- **Restarts.**
  - After changing `ShouldBroadcast` events or queued jobs, restart Koel's Supervisor programs: `sudo supervisorctl restart koel-worker:*`, plus the Reverb program once it exists.
  - Frontend changes need `pnpm build`.
