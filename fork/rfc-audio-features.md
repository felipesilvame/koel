# RFC: Integrating Spotify Audio Features into Koel

> **Status, 2026-11-23.** The dump is not available, so a local worker measures the songs instead (see [AGENTS.md](AGENTS.md), section 4, and the [backlog story](<../docs/features_backlog/01 - Audio analysis worker.md>)). The schema, smart playlists, API and UI are built. The table has no `spotify_id`, `isrc` or `match_method`, and the ETL, the tags and `koel:sync-audio-features` are on hold. What follows is the original proposal.

## 1. Context and background

This RFC summarizes our investigation into a native **Audio Features** integration for Koel (Laravel + Vue). It uses the **Anna's Archive Spotify metadata dump** (`annas_archive_spotify_2025_07_metadata`) alongside Lidarr, which manages the library.

### The dataset

The dump splits its metadata across normalized SQLite 3 databases, compressed with Zstandard (`.zst`) and linked by an internal sequential `rowid`:

| Database file | Role | Needed? |
| --- | --- | --- |
| `spotify_clean.sqlite3.zst` | **Master catalog.** Maps about 256M tracks, artists, albums, titles, Base62 IDs and **ISRC** codes to an internal `rowid`. | **Yes.** It is the lookup bridge, by ISRC or by title. |
| `spotify_clean_audio_features.sqlite3.zst` | **Acoustic metrics.** `danceability`, `energy`, `valence`, `tempo` (BPM), `acousticness`, `instrumentalness`, `liveness`, `speechiness`, `loudness`, `key` and `mode`, keyed by `track_rowid`. | **Yes.** It is the feature's core data. |
| `spotify_clean_playlists.sqlite3.zst` | Scraped playlists and their track order. | No |
| `spotify_clean_track_files.sqlite3.zst` | Index of archived OGG/Opus file hashes by `track_rowid`. | No. We import an existing personal library. |

### Lidarr versus the dump

- **Lidarr and MusicBrainz are the primary source** for file names, the `Artist/Album/Track` folder layout, cover art (`cover.jpg`), and standard ID3/Vorbis tags. They must make sure accurate **ISRC** tags are embedded.
- **Anna's Archive is only for enrichment.** It serves as a fast, offline acoustic lookup, with no rate limits and no reliance on deprecated external APIs.

## 2. Proposed architecture

A first-class integration stores audio features in Koel's relational database and exposes them to smart playlists, search and filtering, and the Vue UI. This is better than working around the problem with unstructured `COMMENT` tags. All module code lives in `app/AudioFeatures/` and `resources/assets/js/audio-features/`, following the isolation rules in [AGENTS.md](AGENTS.md).

### Phase 1: Database schema

Use a dedicated table. Adding columns to `songs` would edit an upstream table that changes often.

**Table `song_audio_features`:**

| Column | Type | Notes |
| --- | --- | --- |
| `song_id` | `string(36)`, primary key | Foreign key to `songs.id` with `cascadeOnDelete()`. `songs.id` is a `varchar(36)` UUID, so follow the pattern of the `genre_song` migration. |
| `spotify_id` | `string(22)`, nullable, indexed | Base62 Spotify ID |
| `isrc` | `string(12)`, nullable, indexed | Koel doesn't store ISRCs, so keep the one the match was made on. |
| `match_method` | `string` | `tag`, `isrc` or `fuzzy`. Lets you audit fuzzy matches later. |
| `danceability`, `energy`, `valence`, `acousticness`, `instrumentalness`, `liveness`, `speechiness` | `float` | 0.0 – 1.0 |
| `tempo` | `float` | BPM |
| `loudness` | `float` | dB, as Spotify reports it |
| `key` | `tinyInteger` | Pitch class 0–11; `-1` if not detected |
| `mode` | `tinyInteger` | `0` = minor, `1` = major |
| `created_at`, `updated_at` | timestamps | |

Spotify's `loudness` is not the same as Koel's own measured loudness in `SongAnalysis` (from `ANALYZE_AUDIO_ON_SCAN`). Keep the two separate.

### Phase 2: Ingestion and matching

There are two ingestion paths, so the feature works both during library scans and through offline batch enrichment.

1. **Embedded custom tags, read during `koel:scan`.**
   - First, an external Python CLI (`mutagen` + `sqlite3`) pre-tags the audio files. It matches local files by **ISRC**, falling back to normalized `artist + title + duration`, against the lookup index.
   - It writes the standard tags (`TBPM`/`BPM`, `TKEY`/`INITIALKEY`) and custom TXXX/Vorbis frames (`SPOTIFY_ENERGY`, `SPOTIFY_DANCEABILITY`, `SPOTIFY_VALENCE` and so on).
   - Koel then reads these tags while scanning and upserts them into `song_audio_features`. Tag parsing lives in `App\Values\Scanning\ScanInformation::fromGetId3Info()`, and persistence in `App\Services\Concerns\ScansAndStoresSong`. Both are upstream touchpoints.
   - An alternative with no upstream edits: let the batch command below read those tags itself with getID3, for songs that have no features yet.
2. **Batch sync with `php artisan koel:sync-audio-features --db=/path/to/spotify_lookup.sqlite3`.** This fills `song_audio_features` for existing tracks directly from the compact lookup database. Steps:
   1. Read the songs lazily through `SongRepository` (a `lazyGet*` method).
   2. Read each file's ISRC tag (ID3v2 `TSRC`, Vorbis `ISRC`) with getID3, since Koel doesn't store it.
   3. Open the lookup database read-only, as an on-demand connection.
   4. Upsert through a service, in batches of 500–1000 rows.
   5. `--force` re-matches songs that already have features.

### Phase 3: Smart playlists and the API

**Backend:**

- Expose the features through a dedicated endpoint, `GET /api/songs/{song}/audio-features`. The existing `songs/{song}/waveform` endpoint is the precedent.
  - Don't add the relation to `Song::$with`. Every song query in the app would load it.
  - Only add a `whenLoaded` field to `SongResource` if list views, such as queue metadata, end up needing the data.
- The smart playlist operators already exist (`SmartPlaylistOperator::IS_BETWEEN`, `IS_GREATER_THAN`, `IS_LESS_THAN`). Add the acoustic fields as new `App\Enums\SmartPlaylistModel` cases (`ENERGY`, `DANCEABILITY`, `VALENCE`, `TEMPO`, `ACOUSTICNESS`), and make them numeric (`isNumeric()`).
  - The query also needs the `song_audio_features` table. Do this either with a one-to-one left join, like the one `SongBuilder` does for `interactions`, or with a relation `whereHas`, like `GENRE` uses through `getManyToManyRelation()`.
  - The rules are applied in `App\Values\SmartPlaylist\SmartPlaylistQueryModifier`.

**Frontend (Vue 3 / TypeScript):**

- Add the acoustic fields to the smart playlist rule builder (`resources/assets/js/config/smart-playlist/models.ts`).
- Show subtle badges or meters (BPM, musical key, energy/mood) in the song details panel, as a new side sheet tab, and optionally in queue metadata.

## 3. Implementation steps

- [ ] **Step 1, data prep.** Write a lightweight Python ETL script. It extracts and joins only `isrc`, `artist`, `title`, `duration_ms` and the audio features from the dump (160 GB+) into a compact lookup index.
- [ ] **Step 2, backend schema.** Add the migration, the `SongAudioFeature` model, and the `HasAudioFeatures` trait (`App\Models\Concerns\HasAudioFeatures`) that provides `Song::audioFeatures()`.
- [ ] **Step 3, scanner and CLI.** Read the acoustic tags during `koel:scan`, and write `php artisan koel:sync-audio-features`.
- [ ] **Step 4, smart playlists and UI.** Add the acoustic fields to the smart playlist query builder, expose the features endpoint, and build the Vue song details tab.
