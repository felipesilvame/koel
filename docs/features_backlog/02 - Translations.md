---
description: Spec and roadmap for translating Koel's interface and letting each user choose a language, starting with Spanish.
---

# Feature Spec & Roadmap: Internationalization (i18n) & Per-User Language Settings

## 1. Objective & Scope
Refactor the **Koel** custom fork (`Laravel` backend + `Vue 3 / TypeScript` frontend) from hardcoded English UI strings into a structured, scalable internationalization (`i18n`) architecture.

The implementation must deliver:
1. **Translation File Architecture:** Decoupled JSON/TypeScript locale dictionaries (`en` as the fallback/base locale, `es` as the first translated target locale).
2. **Per-User Language Persistence:** A user-level `locale` preference stored in MariaDB, exposed via the authentication/profile REST API, and persisted across devices/sessions.
3. **Full-Stack Localization:** Frontend reactive UI translation (`vue-i18n`) paired with backend localized validation/notification messages (`lang/es/`).
4. **Phased Refactoring Roadmap:** A structured, incremental migration plan to extract hardcoded strings across views, modals, stores, and custom fork modules (such as *Jam* and *Audio Features*) without breaking upstream merge paths.

---

## 2. Architecture & Technical Design

### 2.1 Fork Isolation Strategy
Following the repository's upstream isolation rules:
* **Backend (`app/I18n/` & `lang/`):** Encapsulate locale resolution middleware and profile preference updates cleanly without rewriting core Koel authentication controllers.
* **Frontend (`resources/assets/js/i18n/`):** Centralize the `vue-i18n` instance, locale loaders, and translation dictionaries in a dedicated directory, exposing a clean `useI18n()` composable and `$t()` helper across Vue components.

### 2.2 Database & Backend Layer (Laravel + MariaDB)
1. **Users Table Migration:**
   Add a nullable or defaulted `locale` column (`varchar(10)`, default `'en'`) to the `users` table (or inside Koel's existing `user_preferences` JSON column if leveraging native user preferences, though a dedicated `locale` column on `users` enables direct middleware and query access).
2. **Locale Resolution Middleware (`SetUserLocale`):**
   * Inspects `$request->user()?->locale`, falling back to the `Accept-Language` HTTP header (for unauthenticated login screens), and finally `config('app.locale')` (`'en'`).
   * Calls `App::setLocale($locale)` on every API request so Laravel validation errors, HTTP exception messages, and notification payloads automatically render in the user's chosen language.
3. **Profile & Preferences API:**
   * Expose `locale` in `UserResource` (returned on `GET /api/me` and initial app boot payload).
   * Accept `locale` (`in:en,es`) in `PUT /api/me` (or `PATCH /api/me/preferences`) to persist user language changes.

### 2.3 Frontend Layer (Vue 3 + TypeScript + `vue-i18n`)
1. **Library:** Install `vue-i18n@9` (Composition API mode with `legacy: false`).
2. **Lazy-Loaded Locale Dictionaries:**
   * Load `en.json` eagerly as the base fallback language.
   * Dynamically import `es.json` (and future locales) via Vite code-splitting (`import('./locales/es.json')`) when selected by the user or detected on boot, keeping the initial bundle lightweight.
3. **Reactive Synchronization:**
   * Watch `authStore.user.locale` (or `preferenceStore.locale`). Whenever updated:
     * Load the target locale messages if not yet cached.
     * Set `i18n.global.locale.value = newLocale`.
     * Update `<html lang="es">` for browser accessibility, screen readers, and native date/number formatting (`Intl.DateTimeFormat` / `Intl.NumberFormat`).
     * Cache the active locale in `localStorage` (`koel_locale`) so the Login screen immediately renders in the user's last-used language before authentication completes.

---

## 3. Translation File Structure

All frontend translation files live under `resources/assets/js/i18n/locales/`, organized by domain namespace to prevent merge conflicts and simplify maintenance:

```text
resources/assets/js/
├── i18n/
│   ├── index.ts                 # vue-i18n setup, dynamic loader, supported locales registry
│   ├── types.ts                 # TypeScript schema enforcement (ensures es.json matches en.json keys)
│   └── locales/
│       ├── en/
│       │   ├── common.json      # Buttons, actions, generic labels (Save, Cancel, Delete, Search)
│       │   ├── auth.json        # Login, logout, password reset, session errors
│       │   ├── nav.json         # Sidebar, menus, breadcrumbs (Home, Library, Playlists, Queue)
│       │   ├── player.json      # Footer player controls, repeat/shuffle tooltips, volume, queue
│       │   ├── library.json     # Songs, Albums, Artists, Genres, Upload, Media Scan
│       │   ├── playlists.json   # Standard & Smart Playlists, rule operators, folder management
│       │   ├── settings.json    # User Profile, Preferences, Language selector, Admin Users
│       │   └── features.json    # Custom fork features: Jam sessions & Audio Features (BPM, Energy)
│       └── es/
│           ├── common.json
│           ├── auth.json
│           ├── nav.json
│           ├── player.json
│           ├── library.json
│           ├── playlists.json
│           ├── settings.json
│           └── features.json
lang/
├── en/
│   └── validation.php           # Laravel default English messages
└── es/
    ├── validation.php           # Spanish validation messages
    ├── auth.php                 # Spanish authentication responses
    └── messages.php             # Custom API responses (Jam, Audio Features)
```

### Example Translation Files (`en` vs. `es`)

#### `resources/assets/js/i18n/locales/en/settings.json`
```json
{
  "title": "Profile & Preferences",
  "tabs": {
    "profile": "Profile",
    "preferences": "Preferences",
    "themes": "Themes"
  },
  "language": {
    "label": "Display Language",
    "description": "Choose the interface language for your account across all devices.",
    "options": {
      "en": "English",
      "es": "Español (Spanish)"
    },
    "saved": "Language preference updated."
  },
  "account": {
    "name": "Name",
    "email": "Email Address",
    "current_password": "Current Password",
    "new_password": "New Password",
    "save": "Save Changes"
  }
}
```

#### `resources/assets/js/i18n/locales/es/settings.json`
```json
{
  "title": "Perfil y Preferencias",
  "tabs": {
    "profile": "Perfil",
    "preferences": "Preferencias",
    "themes": "Temas"
  },
  "language": {
    "label": "Idioma de la interfaz",
    "description": "Elige el idioma en el que se mostrará la aplicación en todos tus dispositivos.",
    "options": {
      "en": "English (Inglés)",
      "es": "Español"
    },
    "saved": "Preferencia de idioma actualizada."
  },
  "account": {
    "name": "Nombre",
    "email": "Correo electrónico",
    "current_password": "Contraseña actual",
    "new_password": "Nueva contraseña",
    "save": "Guardar cambios"
  }
}
```

#### `resources/assets/js/i18n/locales/es/features.json` (Custom Fork Modules)
```json
{
  "jam": {
    "start_session": "Iniciar sesión Jam",
    "join_session": "Unirse a Jam",
    "leave_session": "Salir de la Jam",
    "end_session": "Finalizar sala para todos",
    "invite_link": "Copiar enlace de invitación",
    "participants": "{count} oyente conectado | {count} oyentes conectados",
    "sync_status": {
      "synced": "Sincronizado",
      "drifting": "Sincronizando audio...",
      "disconnected": "Reconectando..."
    }
  },
  "audio_features": {
    "analyzing": "Analizando espectrograma...",
    "reanalyze": "Re-analizar audio",
    "source_dump": "Anna's Archive",
    "source_worker": "Análisis Local",
    "metrics": {
      "tempo": "Tempo (BPM)",
      "key": "Escala musical",
      "energy": "Energía",
      "danceability": "Bailabilidad",
      "valence": "Valencia (Estado de ánimo)",
      "acousticness": "Acústica"
    }
  }
}
```

---

## 4. Per-User Language Setting Implementation

### Step 4.1: Database Migration (`add_locale_to_users_table.php`)
```php
<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('locale', 10)->default('en')->after('email');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('locale');
        });
    }
};
```

### Step 4.2: Backend Middleware & Profile Validation
1. **Middleware (`app/Http/Middleware/SetUserLocale.php`):**
   * Supported locales allowlist: `['en', 'es']`.
   * Resolves `$locale = $request->user()?->locale ?? $request->getPreferredLanguage(['en', 'es']) ?? 'en'`.
   * Applies `app()->setLocale($locale)`.
2. **Profile Update Validation (`UpdateProfileRequest`):**
   * Add rule: `'locale' => ['sometimes', 'string', Rule::in(['en', 'es'])]`.
   * Persist `$user->locale` on save and return the updated `UserResource`.

### Step 4.3: Frontend `vue-i18n` Bootstrap & Language Switcher
1. **Bootstrap (`resources/assets/js/i18n/index.ts`):**
```ts
import { createI18n } from 'vue-i18n'
import enCommon from './locales/en/common.json'
import enAuth from './locales/en/auth.json'
import enNav from './locales/en/nav.json'
import enPlayer from './locales/en/player.json'
import enLibrary from './locales/en/library.json'
import enPlaylists from './locales/en/playlists.json'
import enSettings from './locales/en/settings.json'
import enFeatures from './locales/en/features.json'

export const SUPPORTED_LOCALES = ['en', 'es'] as const
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

const enMessages = {
  common: enCommon,
  auth: enAuth,
  nav: enNav,
  player: enPlayer,
  library: enLibrary,
  playlists: enPlaylists,
  settings: enSettings,
  features: enFeatures,
}

export const i18n = createI18n({
  legacy: false,
  locale: localStorage.getItem('koel_locale') || 'en',
  fallbackLocale: 'en',
  messages: { en: enMessages },
})

export async function setAppLocale(locale: SupportedLocale): Promise<void> {
  if (!i18n.global.availableLocales.includes(locale)) {
    const modules = await Promise.all([
      import(`./locales/${locale}/common.json`),
      import(`./locales/${locale}/auth.json`),
      import(`./locales/${locale}/nav.json`),
      import(`./locales/${locale}/player.json`),
      import(`./locales/${locale}/library.json`),
      import(`./locales/${locale}/playlists.json`),
      import(`./locales/${locale}/settings.json`),
      import(`./locales/${locale}/features.json`),
    ])

    i18n.global.setLocaleMessage(locale, {
      common: modules[0].default,
      auth: modules[1].default,
      nav: modules[2].default,
      player: modules[3].default,
      library: modules[4].default,
      playlists: modules[5].default,
      settings: modules[6].default,
      features: modules[7].default,
    })
  }

  i18n.global.locale.value = locale
  localStorage.setItem('koel_locale', locale)
  document.documentElement.setAttribute('lang', locale)
}
```
2. **Profile & Preferences UI (`ProfileForm.vue` / `PreferencesView.vue`):**
   * Add a `<select>` dropdown bound to `form.locale` (`English` / `Español`).
   * On change or form submit, call `await setAppLocale(newLocale)` immediately for instant UI feedback and persist via `PUT /api/me`.

---

## 5. Step-by-Step Refactoring Roadmap

### Phase 1: Foundation & Per-User Setting (Week 1)
- [x] **1.1 Backend Schema & API:** Create `add_locale_to_users_table` migration, update `User` `$fillable`/`$casts`, expose `locale` in `UserResource`, and accept `locale` in profile update endpoints.
- [x] **1.2 Backend Localization:** Register `SetUserLocale` middleware in `bootstrap/app.php` API middleware group and install Spanish Laravel language files (`lang/es/`).
- [x] **1.3 Frontend `vue-i18n` Setup:** Install `vue-i18n`, configure `resources/assets/js/i18n/index.ts`, register plugin in `app.ts`, and sync active locale on user login/boot.
- [x] **1.4 Language Selector UI:** Add the Display Language selector to the User Profile / Preferences screen (`settings.json`) and verify instant switching and persistence across reloads.

### Phase 2: Core Shell, Authentication & Navigation (Week 2)
- [x] **2.1 Auth & Onboarding:** Refactor `LoginForm.vue`, `ResetPasswordForm.vue`, and unauthenticated error toasts (`auth.json`).
- [x] **2.2 Navigation & Global Chrome:** Refactor `Sidebar.vue`, `TopBar.vue`, search inputs, and global confirmation modals (`nav.json`, `common.json`).
- [x] **2.3 Audio Player & Queue:** Refactor `FooterPlayer.vue`, playback controls, tooltips, repeat/shuffle states, and `QueueDrawer.vue` (`player.json`).

### Phase 3: Library, Playlists & Admin Views (Weeks 3 – 4)
- [x] **3.1 Music Library Views:** Refactor `SongsView`, `AlbumsView`, `ArtistsView`, `GenresView`, context menus, and `SongList` column headers (`library.json`).
- [x] **3.2 Smart Playlists & Rule Builder:** Refactor `CreateSmartPlaylistForm`, `EditSmartPlaylistForm`, and rule operator labels (`is`, `contains`, `is greater than`, `is between`) (`playlists.json`).
- [x] **3.3 Settings, Upload & User Management:** Refactor `UploadView`, `SettingsView` (media path/scan), and Admin `UsersView` (`settings.json`).

### Phase 4: Custom Fork Modules (Week 5)
- [x] **4.1 Audio Features Integration:** Refactor acoustic metric labels, source badges (*Anna's Archive* vs. *Local Analysis*), and Smart Playlist acoustic filter names (`features.json`).
- [x] **4.2 Real-Time "Jam" Sessions:** Refactor `JamDrawer`, participant counters (using `vue-i18n` pluralization), invite link toasts, and sync status indicators (`features.json`).

### Phase 5: Quality Assurance, Linting & Tooling (Week 6)
- [x] **5.1 Type-Safety & Missing Key Audit:** Configure TypeScript schema typing in `i18n/types.ts` so `pnpm typecheck` fails if `es/` is missing any key defined in `en/`.
- [x] **5.2 ESLint Rule:** Enable `@intlify/vue-i18n/no-raw-text` (warn/error) to prevent future PRs or components from introducing hardcoded English strings.
- [ ] **5.3 Pluralization & Layout Verification:** Audit Spanish UI strings (which are typically ~15–25% longer than English) across mobile/desktop viewports to prevent text truncation or button wrapping in `FooterPlayer` and sidebars.