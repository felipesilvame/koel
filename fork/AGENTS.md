# Fork Rules: Koel Custom Edition

These rules cover fork code. They sit on top of the root `AGENTS.md`: every root rule still applies, and when the two conflict, the root wins. This file adds the fork's layout and its architecture decisions.

## 1. Overview

- **Base:** Koel v10.0.0 (upstream `master` at `b5a0069bc`). The fork's branch is `main`, built on upstream's own history, and `upstream` is `koel/koel`. New releases come in as merges (section 9).
- **Goals:**
  - a custom web UI;
  - **Jam**, synchronized listening for several users at once;
  - **Audio Features**, acoustic metrics that a background worker measures from the audio files;
  - **Translations**, the interface in English, Spanish and five more languages.
- **Specs:** [requirements.md](requirements.md), [roadmap.md](roadmap.md) and [rfc-audio-features.md](rfc-audio-features.md).
- **Server:** Ubuntu Server 26.04 LTS. `/var/www/koel` is the **live production install**. Confirm before running migrations or destructive Artisan commands, and before restarting services.
- **Backend stack:**
  - PHP 8.5 runs on the server, but composer pins the platform to 8.3, so write 8.3-compatible code.
  - Laravel 13 with Sanctum (auth) and Reverb (WebSockets).
  - Redis holds the cache, queue, sessions and Jam state. MariaDB 11.8 is the database, and FFmpeg handles transcoding.
  - Essentia (Python) analyzes audio files, in its own virtual environment.
- **Frontend stack:** Vue 3 (Composition API), TypeScript, Tailwind CSS 4, Vite+ (`vp`), pnpm and Laravel Echo.
- **Infrastructure:** Nginx (`X-Accel-Redirect`), Supervisor, Lidarr (files) and Python 3 (`essentia-tensorflow`).

## 2. Isolation from upstream (critical)

Merging upstream never conflicts on new files, only on edits to upstream files. So:

1. **Backend modules.**
   - Jam code lives in `app/Jam/` (`App\Jam\…`), Audio Features code in `app/AudioFeatures/` (`App\AudioFeatures\…`), and translations code in `app/I18n/` (`App\I18n\…`).
   - Inside a module, mirror the app's own layout: `Http/Controllers`, `Http/Requests`, `Http/Resources`, `Services`, `Repositories`, `Events`, `Values`, `Policies`, `Models`, `Console/Commands`.
   - Upstream's `app/Ai/` sets the precedent for a self-contained module.
2. **One service provider per module.**
   - `App\Jam\JamServiceProvider`, `App\AudioFeatures\AudioFeaturesServiceProvider` and `App\I18n\I18nServiceProvider`, registered in `bootstrap/providers.php`.
   - The provider loads the module's routes, broadcast channels and Artisan commands. Commands outside `app/Console/Commands` are not auto-discovered.
3. **Routes go in `routes/jam.php` and `routes/audio-features.php`.**
   - The provider loads them under the `api` prefix, with the `api` and `auth` middleware.
   - Don't name them `routes/api.*.php`: `RouteServiceProvider::loadVersionAwareRoutes()` treats `routes/api.<x>.php` as an API-version file, picked by the `X-Api-Version` header.
4. **Migrations and factories** go in the usual `database/migrations` and `database/factories`. They are new files, so merges are safe.
5. **Core models.**
   - Add behavior to `Song`, `Album` or `Artist` only when it is truly needed, and only through a trait.
   - Following the root rule, traits live in a `Concerns` folder next to the class that uses them, for example `App\Models\Concerns\Songs\HasAudioFeatures`. The edit to `Song.php` is then a single `use` line.
   - Don't add module relations to `Song::$with`, or every song query would load them.
6. **Frontend modules.**
   - Put them in `resources/assets/js/jam/`, `resources/assets/js/audio-features/` and `resources/assets/js/i18n/`.
   - Plug them into the app through Koel's hook system, `@/hooks`: `doAction`, `applyFilters` and `addToHookSlot`. Hook names live in `@/config/hooks.ts` and in the `HookSlotNames` interface in `types.d.ts`.
   - Some hook points don't exist yet, such as playback events, the footer player and side sheet tabs. When one is needed, add a small hook to the upstream file. Keep the module's logic out of that file.
7. **Record every edit to an upstream file** in the table below, so merges know where to look.

### Upstream touchpoints

| File | Change | Module | Status |
| --- | --- | --- | --- |
| `AGENTS.md` | One line that imports this file | All | Done |
| `bootstrap/providers.php` | Register `JamServiceProvider`, `I18nServiceProvider` and `AudioFeaturesServiceProvider` | Jam, I18n, AF | Done |
| `app/Models/Song.php` | `use HasAudioFeatures;` (`App\Models\Concerns\Songs\HasAudioFeatures`): the `audioFeatures` and `audioFeatureAnalysis` relations and the `audio_analysis_status` attribute | AF | Done |
| `app/Http/Resources/SongResource.php`, `app/Http/Controllers/API/SongController.php` | `audio_features` and `analysis_status`, only on songs whose features were loaded. `show()` loads them, if the module is on | AF | Done |
| `phpunit.xml.dist` | Turns the module off in tests, whatever the server's `.env` says. Otherwise every song a test creates would be queued | AF | Done |
| `app/Models/User.php` | `use HasStaticJams;` (`App\Models\Concerns\Users\HasStaticJams`): casts for the `can_create_static_jams` and `max_static_jams` columns, and the `staticJams` relation | Jam | Done |
| `app/Enums/SmartPlaylistModel.php` | Acoustic fields. They are matched with `whereHas`, so `getManyToManyRelation()` returns their (one-to-one) relation too | AF | Done |
| `resources/assets/js/config/smart-playlist/models.ts`, `components/playlist/smart-playlist/SmartPlaylistRule.vue` (+ spec), `types.d.ts` | Acoustic fields, offered only while the module is on. `SmartPlaylistModel.step` lets a field take fractions, which a number input refuses by default | AF | Done |
| `app/Ai/Tools/CreateSmartPlaylist.php`, `components/ai/AiSamplePrompts.vue` | The assistant knows the acoustic fields, and a sample prompt uses them | AF | Done |
| `resources/assets/js/services/broadcastSubscriber.ts` (+ spec), `resources/assets/js/config/hooks.ts` | `Action.BROADCASTS_SUBSCRIBED`, given the Echo instance, for modules to listen on channels of their own | AF | Done |
| `resources/assets/js/stores/commonStore.ts` | `uses_audio_features`, which the backend adds through `Filter::INITIAL_DATA_FETCHED` | AF | Done |
| `app/Values/Scanning/ScanInformation.php`, `app/Services/Concerns/ScansAndStoresSong.php` | Read acoustic tags during scans | AF | Not needed while the dump is unavailable |
| `resources/assets/js/registerHooks.ts`, `resources/assets/js/app.ts` | Calls `registerJam()` and `registerAudioFeatures()`, then awaits `registerI18n()`; `app.ts` awaits `registerHooks()`, so the app starts in the device's last language | Jam, AF, I18n | Done |
| `resources/assets/js/config/hooks.ts` | `Action.QUEUE_CHANGED`; filters `PLAYBACK_SERVICE`, `QUEUE_PERSISTENCE_ENABLED`, `CROSSFADE_DURATION`, `TRACK_END_INTERCEPTED`, `APP_LAYOUT`, `API_ENDPOINT`, `PREFERENCE_UPDATE_INTERCEPTED` | Jam | Done |
| `resources/assets/js/App.vue`, `resources/assets/js/types.d.ts` | `Filter.APP_LAYOUT` (with the current route) can replace the login screen with another layout, and the app only initializes from the login layout. An `app.layout` hook slot, given `{ layout }`, renders added layouts. The anonymous guest layout uses both | Jam | Done |
| `resources/assets/js/services/http.ts` (+ spec) | `Filter.API_ENDPOINT` (with the method) can change where a request goes. For anonymous guests, the Jam answers some of Koel's endpoints under `jam/{session}/` | Jam | Done |
| `resources/assets/js/stores/preferenceStore.ts` (+ spec) | `Filter.PREFERENCE_UPDATE_INTERCEPTED` can take over saving a preference. Anonymous guests save theirs on the device | Jam | Done |
| `resources/assets/js/stores/preferenceStore.ts` | The proxied setter has a block body. Upstream's arrow fails vite-plus 1.5's `no-setter-return` rule | Lint | Done |
| `resources/assets/js/services/playbackSpeedService.ts`, `resources/assets/js/config/hooks.ts` | `Filter.PLAYBACK_SPEED_LOCKED`: while it is true, everything plays at normal speed and `MiniPlayer` hides the speed button. A Jam locks it, or a listener's saved speed would put them out of step | Jam | Done |
| `resources/assets/js/services/broadcastSubscriber.ts` (+ spec) | `newEchoInstance()` takes the endpoint that authorizes channels. Anonymous guests use `api/jam/broadcasting/auth` | Jam | Done |
| `app/Providers/AppServiceProvider.php` | The `Gate::after` admin check takes any `Authenticatable` and only ever grants a `User`. Typed to `User`, it crashed every authorization check made for an anonymous guest | Jam | Done |
| `resources/assets/js/services/playbackManager.ts` (+ spec) | Filters the resolved service through `PLAYBACK_SERVICE`. Also only deactivates the service being switched away from: deactivating an idle radio service paused and unloaded the shared `<audio>` | Jam | Done |
| `resources/assets/js/services/QueuePlaybackService.ts`, `resources/assets/js/config/hooks.ts` | Applies `TRACK_END_INTERCEPTED` in `onEnded`, `PLAYBACK_ERROR_INTERCEPTED` in `onError` (after the expired-source reload), `CROSSFADE_DURATION` in `onTimeUpdate`, `QUEUE_PERSISTENCE_ENABLED` in `savePosition`. A song that fails to play in a Jam is waited out instead of skipped: skipping either sent `next` to the Jam or fought the reconcile loop, one stream request after another | Jam | Done |
| `resources/assets/js/services/QueuePlaybackService.ts` (+ spec) | The Media Session metadata (title, artist, album, cover) is set in `setNowPlayingMeta()`, not `showNotification()`. Only a song that started from 0 without autoplay being blocked got it, so phones showed no cover for Jam songs, which start midway, or after a reload | Jam | Done |
| `resources/assets/js/stores/playableStore.ts` (+ spec), `resources/assets/js/config/hooks.ts` | `Filter.BUFFERED_SOURCE_URL`: `resolveSourceUrl()` uses a URL the device already holds, without asking the server | Jam | Done |
| `resources/assets/js/stores/queueStore.ts` | Fires `QUEUE_CHANGED` in `saveState()`; the debounced save checks `QUEUE_PERSISTENCE_ENABLED` when it fires | Jam | Done |
| `resources/assets/js/services/broadcastSubscriber.ts` | `init()` keeps its Echo instance in `echo`, for the Jam presence channel | Jam | Done |
| `resources/assets/js/components/layout/app-footer/FooterExtraControls.vue`, `resources/assets/js/types.d.ts` | `footer.extra-controls` hook slot (the sync indicator) | Jam | Done |
| `components/ui/lyrics/LrcLyricsPane.vue` | Tapping a line seeks through `playback()`, resolved at the tap, so a Jam gets to handle it. The player held since the pane opened can be the raw one from before the Jam, which let anonymous guests seek | Jam | Done |
| `side-sheet/SideSheet.vue` (+ spec), `resources/assets/js/config/hooks.ts`, `resources/assets/js/types.d.ts` | `Filter.SIDE_SHEET_TABS`: extra side sheet tabs (`SideSheetExtraTab`: name, label, icon, panel, `needsPlayingSong`), shown after the built-in ones, in the same buttons and `SideSheetPanelLazyWrapper` panels. Names are merged into `SideSheetExtraTabNames`. Extra tabs are never saved as `active_extra_panel_tab`, which the server limits to the built-in tabs. The Jam tab uses it | Jam | Done |
| `side-sheet/SideSheet.vue` | None needed: the Audio Features tab registers through `Filter.SIDE_SHEET_TABS` with `needsPlayingSong: true` | AF | Done |
| `components/screens/ArtistScreen.vue` (+ spec), `profile-preferences/PreferencesForm.vue`, `stores/preferenceStore.ts`, `types.d.ts`, `__tests__/factory/userFactory.ts`, `app/Values/User/UserPreferences.php` (`@property`), `tests/Integration/Casts/UserPreferencesCastTest.php` | `artist_albums_newest_first` preference (new `ArtistAlbumsNewestFirstPreference`, on by default): the artist page lists albums by year, newest first, with undated albums last. Turned off, they keep the server's order (by name) | UI | Done |
| `components/layout/app-footer/index.vue` (+ spec), `AudioPlayer.vue`, `FooterPlayableInfo.vue` (+ spec), `FooterRadioStationInfo.vue` (+ spec), `FooterPlaybackControls.vue`, `FooterQueueButton.vue` (+ spec), `components/ui/FooterPlayButton.vue` (+ spec) | A footer in YouTube Music's style. The footer is a mini player (cover, title, artist • album • year, play and next), and clicking it opens a full player (with nothing playing, it holds only the `Queue` tab and the tabs that need no playing song, such as Jam), which is also what goes fullscreen (new `MiniPlayer.vue`, `FullPlayer.vue` and `NowPlayingByline.vue`). `<audio id="audio-player">` moved out of `AudioPlayer`, into `App.vue` and the guest footer, so the seek bar can appear in both views; its slot also passes `position` and `duration`. `FooterPlayButton` takes a `variant` (`plain` or `filled`), drawn by the new `PlayPauseButton.vue`. The new `composables/useFullPlayer.ts` opens and closes the full player for this footer and the guest one. The queue button scrolls to the current song, as the old footer thumbnail did | UI | Done |
| `App.vue` (+ new spec), `resources/assets/css/partials/shared.pcss`, `components/layout/main-wrapper/index.vue`, `side-sheet/SideSheet.vue` | The footer sits under the content column, passed into `MainWrapper` as its `footer` slot. `MainWrapper` loads lazily, so the footer arrives late, and `<audio id="audio-player">` sits in `App.vue` itself: a Jam resumed on page load drives the player from `app.top` before the footer exists, and without the element it half-joined, keeping the personal queue. On mobile the app shell is fixed to the visible viewport and clips overflow, so the footer stays in place; `html` and `body` use `dvh`, and the full player shows the side sheet tabs at every screen size (on small screens, the side sheet no longer does), shared through `composables/useSideSheetTabs.ts`, `SideSheetTabs.vue` and `SideSheetPanes.vue`. The full player adds a `Queue` tab (new in the `SideSheetTab` type, `QueuePane.vue` with a button that clears the queue, `queue` slot), and its heading names the open tab. The full player doesn't render `FooterExtraControls`, which nothing else uses now, so its new buttons go in `MiniPlayer` by hand: upstream's AirPlay, playback speed and picture-in-picture mini player are there, and listen-only guests get neither speed nor picture-in-picture. `MiniPlayer` doesn't open the full player on clicks inside a popover, such as the speed menu. `MiniPlayer` shows `VolumeSlider` itself: it is what loads the saved volume into the player, so without it everything plays silently. It applies that volume again once preferences load (`components/ui/VolumeSlider.vue` + spec), since the guest footer appears first | UI | Done |
| `components/screens/VisualizerScreen.vue`, `side-sheet/SideSheet.vue` (+ spec), `resources/assets/js/types.d.ts` | The visualizer is a `Visualizer` tab of `SideSheetTabs`, for everyone, anonymous guests included, and with nothing playing. Its pane mounts only while open, so a closed tab doesn't keep drawing. Like the extra tabs, it is never saved as `active_extra_panel_tab`. `VisualizerScreen` is a size container, and its controls stack when it is narrow, as in the side sheet. The screen and its route stay, for the keyboard shortcut | UI | Done |
| `directives/tooltip.ts` (+ spec), `side-sheet/SideSheetTabHeader.vue` | The tooltip placement can also be a directive argument (`v-koel-tooltip:[placement]`). The side sheet tabs take a `tooltipPlacement`: `left` in the side sheet, `bottom` in the full player | UI | Done |
| `components/user/EditUserForm.vue` (+ spec), `resources/assets/js/types.d.ts` | `edit-user-form.fields` hook slot, given `{ user, registerSave }`. What a component passes to `registerSave` runs when the form is saved. The static Jam permission uses it | Jam | Done |
| `resources/assets/js/components/auth/AuthFormCard.vue` | `customLogo` prop replaces the card's header logo. The anonymous guest join form passes a static Jam's logo | Jam | Done |
| `resources/views/base.blade.php` | Renders `jam/preview-meta` (title, description, Open Graph and X card tags) when a `$preview` is passed, so `/jam/join/{code}` unfurls in chat apps. The route is in `routes/jam-web.php` and reuses `IndexController` with clean URLs on | Jam | Done |
| Every component, composable, store, service and config file under `resources/assets/js` that shows text | Hardcoded strings became `t()` / `tc()` calls, and `pluralize()` calls became `tc()`. See section 8 for how to merge these | I18n | Done |
| `resources/assets/js/router.ts`, `composables/usePageTitle.ts`, `config/routes.ts` | `Route.title` can be a function, so titles follow the language | I18n | Done |
| `config/tables.ts`, `config/smart-playlist/{models,operators}.ts` | Labels are getters that translate when read | I18n | Done |
| `composables/useForm.ts` | `toast.loading` can be a function, for forms that stay mounted when the language changes | I18n | Done |
| `components/screens/SettingsScreen.vue`, `profile-preferences/PreferencesForm.vue` | Section lists are computed, and labels that were assembled word by word are whole sentences | I18n | Done |
| `services/passkeyService.ts` (+ specs of the passkey forms) | The `PASSKEY_*_MESSAGE` constants moved to the dictionaries | I18n | Done |
| `services/http.ts` | Sends the app's language as `Accept-Language` | I18n | Done |
| `resources/assets/js/remote/app.ts` | Restores the device's last language before mounting | I18n | Done |
| `resources/assets/js/__tests__/TestHarness.ts` | Installs the `vue-i18n` plugin in rendered components | I18n | Done |
| `app/Values/User/UserPreferences.php` | `@property` for `locale` | I18n | Done |
| `resources/lang/es/*.php` | Complete Spanish messages, replacing the partial upstream files | I18n | Done |
| `package.json`, `pnpm-lock.yaml`, `vite.config.ts` | `vue-i18n` and its build flags | I18n | Done |
| `pnpm-workspace.yaml` | The `vite` alias points at `vite-plus-core@1.5.1`, the same version as `vite-plus`. Upstream bumped `vite-plus` alone, and `vp build` refuses to run on mismatched versions | Build | Done |
| `composer.json`, `composer.lock` | `symfony/mailgun-mailer` and `symfony/http-client`, since production sends mail through Mailgun | Mail | Done |
| `.vite-hooks/commit-msg` | Runs `commitlint` from `node_modules/.bin`, which the hook runner puts on the `PATH`, as `pre-commit` does with `vp`. Upstream's `npx` doesn't exist on this server: Ubuntu's Node package comes without npm | Tooling | Done |
| `.env.example`, `docs/environment-variables.md` | New environment variables (kept in sync, per the root rule). Jam added none | AF | Done |

## 3. Jam architecture

- **Persistence versus temporary state.**
  - The relational database keeps session metadata (`jam_sessions`: `uuid`, `code`, `static_jam_id`, `host_id`, `name`, `is_active`, `allow_guest_queue`, `allow_guest_control`, `allow_anonymous_guests`) and membership (`jam_participants` for users, `jam_anonymous_guests` for guests without an account). Membership is in the database, not Redis, because channel authorization, removing a participant and handing over the host all depend on it, and a cache flush must not throw everyone out.
  - Redis keeps the changing playback state (`current_song_id`, `is_playing`, `position_ms`, `updated_at_server_ms`, `version`) and the ordered queue (`song_ids`, `version`). The keys are `jam:session:{uuid}:state` and `jam:session:{uuid}:queue`, behind `App\Jam\Services\JamStateStore`, which tests back with the array store.
  - The transitions themselves (play, next, previous, the end of a song, replacing the queue) are pure methods on `App\Jam\Values\JamState`. A transition that changes nothing returns the same state, so no version moves and nothing is broadcast.
- **Time sync.**
  - The server is the only source of truth. Playback states carry `server_time_ms`, and players estimate their clock offset from `GET api/jam/clock`.
  - Players compare versions and ignore an older state, since the same state arrives twice: in the response to whoever changed it, and in the broadcast.
- **Drift is tolerated** (`jam/utils/drift.ts`), because correcting it is what listeners hear: every jump rebuffers, and speed changes stutter on phones.
  - A device jumps to the Jam's position when someone moves it (a new song, a seek, resuming), and at most twice on its own within 15 seconds after that.
  - Past that, it plays on undisturbed. More than 6 seconds off, the footer indicator offers to sync (`jamSession.syncNow()`).
- **The next song is downloaded whole** (`jam/services/jamSongBuffer.ts`) and plays from memory, since browsers don't let an app lengthen their streaming buffer. The first song after joining, or one jumped to, streams as usual.
- **Playback interception.** While a Jam is active, `playback()` hands out `jamPlayback`, a proxy of the queue player (`PLAYBACK_SERVICE` filter). What the app asks of it (play, pause, seek, next, queue-and-play) goes to the Jam API. The Jam drives the raw `QueuePlaybackService` instance itself, past the proxy, so applying a remote change never sends it back; this replaces the planned `isRemoteAction` flag. Local queue edits reach the Jam through `QUEUE_CHANGED` as a whole-queue replace, and the server only lets guests without control add songs.
- **Listening alone.** A guest without control who plays, pauses, skips, stops or seeks *detaches* (`jamStore.state.detached`): the action runs on the local player only, and that device stops following the Jam. It ignores playback and queue updates, sends no queue changes or song endings, and the proxy passes everything straight through. The footer indicator turns gray; clicking it calls `jamSession.goLive()`, which syncs the Jam's queue and playback again. A detached guest goes live automatically when they're given control.
- **Closing the page leaves the Jam.** On `pagehide` the frontend sends `POST api/jam/{uuid}/leave` as a `keepalive` fetch, so the request outlives the page; a host leaving that way ends the Jam for everyone. Browsers can't tell a reload from a close, so a reload leaves too and doesn't rejoin. The host gets the browser's "leave site?" prompt first (`beforeunload`). A page restored from the back-forward cache resyncs, finds it's no longer a participant, and exits.
- **One account on several devices.** Devices share the account's membership, so `JamDeviceRegistry` (cache) tells them apart by the random id each page sends with its sync and its leave (`jam/utils/jamDevice.ts`). The first device leads. The others get `listens_only` from the sync, and act like guests without control: no commands, no queue edits, pausing listens alone. They still report song ends, which the Jam ignores twice. Leaving from one device keeps the account in the Jam while another has synced in the last two minutes. The presence channel can't tell devices apart: it lists one member per account.
- **A song that won't play on a device** is waited out there, not skipped (`PLAYBACK_ERROR_INTERCEPTED`, `jamPlayer.sitOutUnplayableSong`). Skipping sent `next` for everyone, or fought the reconcile loop.
- **Broadcasts** go out on the presence channel `jam.{uuid}` with `ShouldBroadcastNow`, so a busy queue worker can't delay them: `.jam.playback`, `.jam.queue` (version only, since a long queue would not fit in a broadcast), `.jam.session` (settings, host and members) and `.jam.closed`.
- **Concurrency.** Any action that changes a session's state in Redis takes an atomic lock, `jam:{uuid}`, held for at most 3 seconds. This stops two users who edit the queue at the same moment from overwriting each other.
- **Anonymous guests.** People without an account can join with the code and a name, and only listen.
  - They are `App\Jam\Models\AnonymousGuest` rows, one per guest and Jam, never `users` rows. Leaving, being removed, the host turning `allow_anonymous_guests` off, or the Jam ending deletes the guest and their tokens.
  - They hold a Sanctum token with the single ability `jam:listen`, on a guard of their own (`jam-guest`): Sanctum's `api` guard only accepts tokens of users. `jam.listener` routes accept either kind of listener, and `jam.listener:jam-guest` routes accept guests only.
  - Koel's own `auth` routes answer an unknown token with 401, and the frontend logs out on a 401. `ForbidAnonymousGuestsOnUserRoutes` runs ahead of `auth` and answers a guest's token with 403 instead.
  - Once `jam.listener` picks the `jam-guest` guard, it is the default for the rest of the request. Never call Koel's `User`-typed policies, resources or permission checks there: spatie/permission would look the host's permissions up on the wrong guard. Guests get their own resources (`JamArtistResource`, `JamAlbumResource`, `JamRadioStationResource`), and songs are shaped for the host with `SongResource::for()`.
  - What they can reach is scoped to the Jam: the queued songs and their artists and albums (`JamQueueInspector`), and the public radio stations of the host's organization. They stream through signed URLs that name them (`JamStreamUrlSigner`, `routes/jam-web.php`), which stop working once the guest is gone.
  - The frontend gives them a layout of their own (`jam/components/anonymous-guest/`). It reuses Koel's side sheet, visualizer, mini player, full player and preferences form, and has the Jam answer the library endpoints those call (`jam/utils/jamScopedEndpoint.ts`). The shared players take `listenOnly`, which removes library links, dragging, seeking and the context menu, and a `controls` slot for the guest's play button. Pausing makes a guest listen on their own, playing catches up with the Jam, and they can't skip, seek, edit the queue or report the end of a song. Closing the page leaves the Jam and signs them out; the join form remembers their code and name. iOS often kills a page in the background without `pagehide`, so `JamAttendanceService` also drops a guest from any Jam once they stop syncing for `JamSession::ANONYMOUS_GUEST_TIMEOUT_MINUTES` (5). Anyone's sync, the host's included, runs that check.
- **Static Jams.** An `App\Jam\Models\StaticJam` is a permanent link (`/jam/s/{code}`) with its own branding and rules. It keeps all of them, and its room is the one `JamSession` that has its `static_jam_id`, so playback, the queue, the channel, streams and anonymous guests work as in any Jam.
  - The session mirrors the code, name, activity and `allow_*` settings (`StaticJam::toSessionAttributes()`). Change them on the static Jam only: `StaticJamService` carries them over through `JamSessionService::bringInLineWith()`, and `JamSessionPolicy` forbids configuring or ending a room from the inside.
  - `host_id` is the owner, or whoever the owner handed over to on leaving. The owner gets it back on returning, and when a stand-in leaves. A room whose host isn't a participant is *unattended*.
  - `StaticJamRoomKeeper` reacts to arrivals and departures. An empty room stands by (`auto_pause_when_empty`) or plays on, and whoever arrives first gets it going from where it stood, or from where it would be by now (`UnattendedJam`). In an unattended room with nothing playing, the first song added starts by itself.
  - `JamAttendanceService` removes listeners who vanished without leaving, since the room never ends and clears them out. Each sync notes the listener as seen (`updated_at` of the membership row). Whoever joins, syncs or asks for their current Jam has those silent for `JamSession::LISTENER_TIMEOUT_MINUTES` dropped (anonymous guests sooner, as above), and an empty room is held where the last of them was seen. There is no scheduled job.
  - Users need `can_create_static_jams`, up to `max_static_jams` rooms. Admins need neither, can change anyone's, and alone deactivate rooms. Taking the permission back, or lowering the limit, leaves rooms open. An owner without the permission can only delete theirs.
  - `settings` is a JSON column behind `App\Jam\Values\StaticJamSettings`: a new setting needs a property with a default, a validation rule and no migration. `App\Jam\Enums\RoomTheme` lists Koel's built-in themes, and `roomThemes.spec.ts` fails when the two lists differ.
  - The room's theme (`jam/services/roomTheme.ts`) changes the theme preference in memory only. Never save the whole `preferenceStore.state` without `roomTheme.personalThemeId`, or the room's theme becomes the user's own.
  - Link previews are PNGs (`JamInviteImageRenderer`), since stored images are AVIF or WebP, which many crawlers don't read.
- **Reuse what Koel already has.**
  - **Realtime connection.** `services/broadcastSubscriber.ts` already creates a Laravel Echo instance; join the presence channels on it. Channel auth goes through the existing `api/broadcasting/auth` route (Sanctum), and the frontend reads its Reverb connection details from `window.KOEL.reverb` (`resources/views/base.blade.php`).
  - **Remote control.** Koel's remote control (the `koel.{publicId}` channel, `services/socketService.ts`) is peer-to-peer client events. Jam is driven by the server, so don't build on it.
  - **Local queue.** Koel saves each user's queue on the server (`QueueState`, `api/queue/state`). Pause that saving while a Jam is active, so leaving the Jam brings back the previous queue.
  - **Roles.** Jam participant roles (host, guest) get their own enum. They are unrelated to Koel's account roles in `App\Enums\Acl\Role`, which also include a `GUEST`.

## 4. Audio Features architecture

- **Source.** The Anna's Archive dump is not available, so a local worker measures every song from its audio file, and nothing depends on the dump. `AudioFeatureSource` still names it: if it is ever imported, its rows live next to the worker's, on the same scales. The worker never replaces features that a song already has, unless an admin asks it to.
- **Switch.** `AUDIO_FEATURES_ENABLED` (`config/audio-features.php`) turns the whole module on. While it is off, nothing is queued, the endpoints answer 404, the frontend hides the tab and the smart playlist fields, and `GET songs/{song}` leaves the features out. So code can go live before its migrations have run. With it on but no working Python interpreter, nothing is queued either.
- **Persistence.**
  - `song_audio_features` (`SongAudioFeature`) holds the facts, one row per song. `song_id` is both the primary key and a `string(36)` foreign key with `cascadeOnDelete()`. The values follow Spotify's conventions: `tempo` is 0 and `key` is -1 when none was detected.
  - `audio_feature_analyses` (`AudioFeatureAnalysis`) holds how far the worker got: `pending`, `processing`, `completed` or `failed`. It is a table of its own because a song can have features without being analyzed here, or keep them while it is analyzed again.
- **What queues a song.** `QueueNewSong` queues every new song (scan, upload or watched folder), and `QueueSongsWithoutFeaturesPostScan` queues the backlog after each scan. Songs that failed before are only queued again by `koel:analyze-missing-features --retry-failed` or by an admin. Both listeners are wrapped in `rescue()`, so they can't break a scan. `QueueNewSong` listens to the model event by name: `Song::observe()` in a service provider boots the model too early, and turns off auditing of songs.
- **`AnalysisQueue` dispatches with `dispatch()`, not with Koel's `Dispatcher` facade.** That one runs jobs in place when nothing is broadcast, which is this server's setting, and would block the request or the scan.
- **The job** (`AnalyzeSongAudioFeaturesJob`) is unique per song and runs on the `audio-analysis` queue, which has its own Supervisor worker. Timeouts nest: the analyzer (100 s) < the job (120 s) < `retry_after` (360 s).
- **The analyzer** is `scripts/analyze_track.py`, which prints JSON and nothing else. `scripts/audio-features/install.sh` provisions it. Keep these in mind when changing it:
  - Import Essentia only inside functions, after `limit_resources()`. The scaling functions then need no Essentia, and `tests/Python` tests them with plain Python.
  - Measure loudness at 44.1 kHz. Essentia's EBU R128 filter diverges on 96 kHz files.
  - The DEAM model's metadata names its outputs in the wrong order. The first is arousal, the second valence.
  - The scaling constants were set by hand on about 45 songs of this library. They are estimates, not Spotify's numbers.
  - The models are licensed for non-commercial use (CC BY-NC-SA 4.0), so they are downloaded and never committed.
- **Realtime.** `SongAudioFeaturesAnalyzed` goes out on the private channel `audio-features` when an analysis ends, failed or not. It is a queued broadcast on the default queue, so a broken WebSocket server can't fail an analysis. While a song is being analyzed, the open tab also refetches every 15 seconds, for installs without a broadcaster.
- **API.** `GET songs/{song}/audio-features` for anyone who can access the song, and `POST songs/{song}/analyze-features` for admins. `SongResource` includes the features only when they were loaded: don't add the relation to `Song::$with`.
- **Smart playlists.** The acoustic fields are `SmartPlaylistModel` cases. Songs without features match no comparison, and do match *is not*.
- **Loudness.** `song_audio_features.loudness` is this module's own. Koel separately measures loudness in `SongAnalysis` (`ANALYZE_AUDIO_ON_SCAN`, Plus only). Don't merge the two.

## 5. Common commands

### Backend and services

- Dev environment: `composer dev`. Don't use `php artisan serve` or `npm run dev`; `pnpm dev` is disabled on purpose.
- WebSocket server: `php artisan reverb:start --port=8081 --debug`.
- Queue worker: `php artisan queue:work`. In production, Supervisor runs it as `koel-worker`.
- Scan the library: `php artisan koel:scan`.
- Queue songs without acoustic metrics: `php artisan koel:analyze-missing-features [--limit=50] [--retry-failed]` (`--limit=0` for all).
- Analyze one file by hand: `/opt/koel-mir-venv/bin/python scripts/analyze_track.py <file>`.
- Analyzer tests: `python3 -m unittest discover tests/Python`.
- Tests use PHPUnit, not Pest: `QUEUE_CONNECTION=sync php artisan test --compact <file or --filter>`. On this server, first make sure `bootstrap/cache/config.php` doesn't exist. If config is cached, the tests run against the production database.
- The server's `.env` sets `STREAMING_METHOD=x-accel-redirect`, whose adapter calls `exit()`. A test that streams a song ends the whole PHPUnit run there, with exit code 0 and no report, so it seems to pass. Pin `koel.streaming.method` to `php` in such tests, as `AnonymousGuestStreamTest` does, and run the full suite as `QUEUE_CONNECTION=sync STREAMING_METHOD=php php artisan test --compact`: upstream's `SongPlayTest` doesn't pin it.
- Always set `QUEUE_CONNECTION=sync` when running tests on this server. `phpunit.xml.dist` only sets the old `QUEUE_DRIVER`, so with the server's `.env` the tests queue their jobs on the live Redis, and the production worker runs them: most fail, but `PruneLibrary` and `LibraryChanged` run for real.
- Before opening a PR: `composer cs`, `composer lint` and `composer analyze`.
- Retake the screenshots of `SHOWCASE.md` after a change to the interface: `PLAYWRIGHT_MODULE=<path to playwright's index.mjs> node scripts/showcase/capture.mjs`. It runs the built frontend (`public/build`) in headless Chromium against the mocked data in `scripts/showcase/`, and touches neither the server nor the database. A new API call needs an answer in `mockApi.mjs`: the script lists the ones it couldn't answer.

### Frontend

- Production build: `pnpm build`.
- Type check: `pnpm typecheck`.
- Format, lint and type check together: `vp check resources/assets`.
- Tests: `vp test`.

## 6. Code standards

These add to the root `AGENTS.md`; it wins on any conflict.

- **PHP / Laravel**
  - Add `declare(strict_types=1);` to every new file under `app/Jam/`, `app/AudioFeatures/` and `app/I18n/`. This is a fork choice; upstream files don't use it.
  - Formatting is `mago format` (`composer cs:fix`), not PSR-12 tooling.
  - Validate all API input with Form Requests that use rule builders. Shape JSON responses with API Resources.
  - Value objects follow the root shape: a `final readonly` class with a private constructor and `::make()`. Don't create separate "DTO" classes.
  - Reads go through repositories and writes through services. Controllers stay thin.
  - Changes to a Jam session's Redis state take the atomic lock described in section 3.
- **TypeScript / Vue 3**
  - Every new component uses `<script setup lang="ts">`.
  - No `any`. Define explicit interfaces (`JamSession`, `JamPlaybackState`, `JamParticipant`, `AudioFeatures`) in each module's `types.ts`.
  - Style with Tailwind utility classes. Avoid custom global CSS, except for theme variables.
  - Follow `resources/assets/js/AGENTS.md`.

## 7. Infrastructure notes (Ubuntu Server)

- **Streaming.** Production audio streaming depends on Nginx's `X-Accel-Redirect` pointing at the protected music folder (`STREAMING_METHOD=x-accel-redirect`). Don't change how `app/Services/Streamer/` delivers audio files to plain PHP streaming.
- **Audio analysis.** To set it up, or to repair it after a Python upgrade:
  1. `sudo scripts/audio-features/install.sh`.
  2. `sudo cp scripts/audio-features/koel-audio-worker.conf /etc/supervisor/conf.d/`, then `sudo supervisorctl update`.
  3. `php artisan migrate`.
  4. Set `AUDIO_FEATURES_ENABLED=true` in `.env`, and restart `koel-worker` and `koel-audio-worker`.
  5. `sudo -u www-data php artisan koel:analyze-missing-features --limit=0` to queue the existing library.
- **Restarts.**
  - After changing `ShouldBroadcast` events or queued jobs, restart Koel's Supervisor programs: `sudo supervisorctl restart koel-worker:* koel-audio-worker`, plus the Reverb program once it exists.
  - Frontend changes need `pnpm build`.

## 8. Translations

- **Language preference.** The user's language is the `locale` preference (`App\I18n\Values\User\Preferences\LocalePreference`), registered through `UserPreferences::register()`. It needs no migration and no edits to `User`, `UserResource` or the profile endpoints, and is saved through `PATCH me/preferences` like any other preference. Anonymous Jam guests keep theirs on the device.
- **Server messages.** `SetUserLocale` runs first in the `api` group and follows the user's preference. Requests without a user follow `Accept-Language`, which the frontend sets to the language it shows. The server's messages are in `resources/lang`. Don't create a top-level `lang/` folder: Laravel would use it instead of `resources/lang`.
- **Dictionaries** are in `resources/assets/js/i18n/locales/{en,es}`, one JSON file per area. English ships with the app and Spanish loads on demand. To add a language, add its folder, extend `SUPPORTED_LOCALES`, `loadMessages` and `pluralRules` in `i18n/index.ts`, add a case to `App\I18n\Enums\SupportedLocale`, add its entry to `language.options` in every `settings.json`, add `resources/lang/{locale}/` plus `resources/lang/{locale}.json`, and list it in `locales.spec.ts`. English, Spanish, Chinese (`zh`, Simplified), Portuguese (`pt`, Brazilian-neutral), French, Italian and German ship today. French and Portuguese use `singularBelowTwo` as their plural rule.
- **In code**, import from `@/i18n`:
  - `t('area.key', { name })` translates. An unknown key fails the type check, and so does a key missing from Spanish.
  - `tc('area.key', count)` translates a `one | many` message and formats `{count}`. Don't use `pluralize()`.
  - `<i18n-t keypath="area.key" scope="global">` is for sentences with a link or an icon inside. Never build a sentence from translated pieces.
  - Use `formatNumber()` and `formatTimeAgo()` from `@/i18n/formatters`, and pass `currentLocale()` to `Intl` and `toLocale*String()`.
- **Translate when reading, not once.** Koel keeps many screens mounted, so a `t()` call that runs at module load or directly in `<script setup>` keeps the old language after a switch. Put it in the template, a `computed`, a getter or a function. Modals and `v-if` screens are safe, since they mount again.
- **Escaping.** In the dictionaries, write `{'@'}` for `@` and `{'|'}` for a literal `|`.
- **Not translated:** names stored as data (*Unknown Artist*, *Various Artists*, genres, themes, visualizers), Koel's own email templates, and error messages that upstream's PHP code hardcodes.
- **Merging upstream.** On a conflict in a component, take upstream's version and reapply `t()`. Then run `vp test resources/assets/js/i18n`: `rawText.spec.ts` lists the new English text in templates and any new `pluralize()` call. It doesn't look at strings in scripts, such as toasts, so check those in the diff.

## 9. Merging upstream

`main` is built on upstream's history, so a new Koel release comes in as a merge, never as copied files.

1. `git fetch upstream --tags`, then merge the release tag (or `upstream/master`) into a branch of `main`.
2. Conflicts only come from the upstream files in the touchpoints table. In a translated component, take upstream's version and reapply `t()` (section 8).
3. Never hand-merge a lock file. Take upstream's `composer.lock` and `pnpm-lock.yaml`, then let the tools add the fork's packages: `composer update symfony/mailgun-mailer symfony/http-client` and `pnpm install`.
4. On this server, give any checkout other than the live one its own `.env` (SQLite, array cache, sync queue) before running composer or Artisan in it. Without one, composer copies `.env.example`, whose database is `koel` on 127.0.0.1: the live database's name.
5. Look for new upstream features the fork's UI hides. The custom player doesn't render `FooterExtraControls`, so a new footer button has to go in `MiniPlayer.vue` as well.
6. Run `vp test resources/assets/js/i18n`, translate what it lists into every language, and look through new script strings, such as toasts, by hand.
7. Run the gates (`composer cs`, `composer lint`, `composer analyze`, `vp check resources/assets`, `pnpm typecheck`), both test suites and `pnpm build`.
