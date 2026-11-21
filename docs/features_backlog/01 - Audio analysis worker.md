# Feature Spec: Background Audio Analysis Worker (`song_audio_features`)

## 1. Objective (What does it need to do?)
Implement an asynchronous background processing service (*Queue Worker*) integrated into the **Koel** architecture to directly analyze the audio signal of any track whose acoustic metadata (`danceability`, `energy`, `valence`, `tempo`, `loudness`, `key`, `mode`, `acousticness`, `instrumentalness`, `liveness`, `speechiness`) is not found in the offline **Anna's Archive** dump.

The worker must:
1. Detect newly indexed (`koel:scan`) or synced (`koel:sync-audio-features`) tracks that lack an entry in the `song_audio_features` table.
2. Execute a local *Music Information Retrieval* (MIR) engine (**Essentia** in Python) against the physical audio file stored in `/home/media/library` without blocking HTTP requests or audio streaming.
3. Persist the normalized values into MariaDB (`song_audio_features`), flag their origin (`source = 'local_worker'`), and broadcast a real-time event to update the frontend UI.

---

## 2. Rationale (Why are we building this?)
* **100% Library Coverage:** The Anna's Archive dump (`2025_07`) covers ~256M commercial tracks, but misses releases published after July 2025, independent/local music, unofficial remixes, demos, or tracks lacking a valid ISRC.
* **Consistent Smart Playlists & Recommendations:** Without these attributes, dynamic playlists filtered by mood, BPM, or energy silently ignore newly released or local tracks.
* **Zero External API Dependencies:** Eliminates reliance on deprecated or rate-limited Spotify API endpoints, keeping the entire pipeline self-hosted on the Ubuntu 26.04 server.
* **Non-Blocking User Experience:** Spectral and Deep Learning inference (CNNs over Mel-Spectrograms) takes ~1–4 seconds per track; offloading this workload to a Redis/Supervisor queue worker prevents PHP-FPM timeouts and stalls during automated Lidarr imports.

---

## 3. Architecture & Implementation Strategy (How will it work?)

### Execution Pipeline
```text
[Lidarr Import / koel:scan]
        │
        ▼
[Anna's Archive SQLite Lookup] ──(ISRC/Metadata Match)──► [Save to song_audio_features (source: annas_archive)]
        │
    (No Match)
        ▼
[Dispatch Job: AnalyzeSongAudioFeaturesJob] ──► [Redis Queue: "audio-analysis"]
                                                         │
                                                         ▼
                                    [Supervisor Worker: queue:work --queue=audio-analysis]
                                                         │
                                                         ▼
                                    [Python CLI + Essentia (DSP + Discogs-EffNet/MusiCNN)]
                                                         │
                                                         ▼
                                    [Upsert into MariaDB: song_audio_features (source: local_worker)]
                                                         │
                                                         ▼
                                    [Broadcast WebSocket Event (Laravel Reverb)] ──► [Vue 3 Frontend]
```

### Acoustic Feature Extraction Engine (Python Micro-CLI)
A self-contained CLI script will be created at `/var/www/koel/scripts/analyze_track.py` (executed inside a dedicated virtual environment at `/opt/koel-mir-venv`) that accepts an audio file path and outputs standardized JSON to stdout:

Temporal & Rhythmic Analysis (DSP): `RhythmExtractor2013` for `tempo` (BPM) and _Detrended Fluctuation Analysis_ (DFA) over the beat envelope for `danceability`.

Spectral & Tonal Analysis: Chroma vectors for `key` (`0–11`) and `mode` (`0` minor / `1` major), plus ITU-R BS.1770 perceptual loudness integration for `loudness` (LUFS/dB) and `energy`.

High-Level Classification (TensorFlow/ONNX): Pre-trained Essentia models (`MusiCNN` / `Discogs-EffNet`) over Mel-Spectrograms to infer `valence`, `acousticness`, `instrumentalness`, `speechiness`, and `liveness` normalized to `0.0 – 1.0`.

## 4. High-Level Changes Required
### A. Ubuntu Server 26.04 Infrastructure
- Isolated Python Environment: Provision `/opt/koel-mir-venv` with `essentia-tensorflow` and `numpy`, readable/executable by `www-data` and the `media` group.

- Dedicated Supervisor Queue: Add a separate program definition in `/etc/supervisor/conf.d/koel-audio-worker.conf` listening exclusively to the `audio-analysis` queue (`--sleep=5 --tries=2 --timeout=120 --memory=512`), ensuring CPU-bound audio analysis never delays fast Koel jobs or real-time Jam WebSocket events.

### B. Backend (Laravel — /var/www/koel)
Following the fork isolation convention to keep clean merge paths with Koel upstream:

1. Database & Model (`app/Models/SongAudioFeature.php`):
  - Add `source` (`enum('annas_archive', 'local_worker', 'manual')`) and `analyzed_at` (`timestamp`, nullable) columns to `song_audio_features`.
  - Track processing state in cache/DB (`pending`, `processing`, `completed`, `failed`) to prevent duplicate queueing of the same track.

2. Asynchronous Job (`app/Jobs/AnalyzeSongAudioFeaturesJob.php`):
  - Implements `ShouldQueue` and `ShouldBeUnique` (keyed by `song_id`).
  - Runs `Symfony\Component\Process\Process` invoking `/opt/koel-mir-venv/bin/python /var/www/koel/scripts/analyze_track.py "{song->path}"`.
  - Validates the returned JSON payload, persists metrics into `song_audio_features`, and broadcasts `SongAudioFeaturesAnalyzed` via _Laravel Reverb_.

3. Scanner & Artisan Command Hooks:
  - Within `koel:sync-audio-features` and `post-koel:scan`: query songs missing an `audioFeatures` relationship and dispatch `AnalyzeSongAudioFeaturesJob::dispatch($song)->onQueue('audio-analysis')`.
  - Provide a manual batch command `php artisan koel:analyze-missing-features {--limit=50}` to process backlog tracks on demand.

4. REST API Endpoints (`routes/api.base.php`):
  - POST `/api/songs/{song}/analyze-features`: Allows admins to manually trigger re-analysis of a track from the UI.
  - Expose `audio_features` and `analysis_status` inside `SongResource`.

### C. Frontend (Vue 3 + TypeScript — `resources/assets/js/`)
1. Types & Reactive Store (`types.ts` / `songStore.ts`):
  - Extend the `Song` interface with `audio_features?: SongAudioFeatures | null and analysis_status?: 'pending' | 'processing' | 'completed' | 'failed'`.
  - Subscribe to Laravel Echo channels to listen for `SongAudioFeaturesAnalyzed` events and reactively update track metadata in memory without requiring a page reload.

2. Song Details Panel (`SongInfo` / `ExtraDrawer`):
  - Display a subtle status indicator (_"Analyzing audio spectrum..."_ with a spinner) while `analysis_status` is `pending` or `processing`.
  - Render acoustic metrics (BPM, Musical Key, Energy/Danceability/Valence progress bars) alongside a discreet source badge (_Anna's Archive_ vs. _Local Analysis_).
  - Include a _"Re-analyze Audio"_ action button wired to `POST /api/songs/{song}/analyze-features` for admins.

3. Smart Playlist Builder:
  - Ensure numeric rule filters (tempo, energy, danceability, valence) operate seamlessly across both dump-imported records and worker-generated records.