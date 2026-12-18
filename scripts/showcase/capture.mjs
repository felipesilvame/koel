/**
 * Takes the screenshots of SHOWCASE.md from the built frontend (`public/build`), run against mocked data.
 *
 *   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright/index.mjs node scripts/showcase/capture.mjs [--only <name>] [--out <dir>]
 *
 * Playwright isn't a dependency of the project: install it anywhere, with its Chromium, and point at it.
 */

import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { library } from './library.mjs'
import { scenarios } from './scenarios.mjs'
import { openStage } from './stage.mjs'

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright')

const DESKTOP = { viewport: { width: 1440, height: 900 } }
const PHONE = { viewport: { width: 390, height: 844 }, mobile: true }

const FEATURED_POSITION_SECONDS = 47
const SETTLE_MS = 1200
const TOAST_MS = 7000

const argumentAfter = flag => {
  const index = process.argv.indexOf(flag)

  return index === -1 ? null : process.argv[index + 1]
}

const outputDir = resolve(argumentAfter('--out') ?? join(import.meta.dirname, '../../showcase'))
const onlyShot = argumentAfter('--only')

const albumNamed = name => library.albums.find(album => album.name === name)
const artistNamed = name => library.artists.find(artist => artist.name === name)
const playlistNamed = name => library.playlists.find(playlist => playlist.name === name)

/** What a shot can do with the page it is taken from. */
const directorOf = ({ page }) => {
  const settle = (milliseconds = SETTLE_MS) => page.waitForTimeout(milliseconds)

  const goTo = async hash => {
    await page.evaluate(target => {
      location.hash = target
    }, hash)

    await settle()
  }

  const waitUntilPlaying = () =>
    page.waitForFunction(() => {
      const audio = document.querySelector('#audio-player')

      return audio && !audio.paused && audio.currentTime > 0.3
    })

  const playFeaturedSong = async () => {
    await goTo(`/albums/${albumNamed('Chrome Tides').id}`)
    await page
      .locator('.song-item')
      .nth(library.featuredSong.track - 1)
      .dblclick()
    await waitUntilPlaying()

    await page.evaluate(seconds => {
      document.querySelector('#audio-player').currentTime = seconds
    }, FEATURED_POSITION_SECONDS)

    await settle()
  }

  const openFullPlayer = async () => {
    await page.getByTestId('mini-player').click({ position: { x: 120, y: 24 } })
    await page.locator('.full-player').waitFor()
    await settle()
  }

  const showFullPlayerTab = async (tab, milliseconds = SETTLE_MS) => {
    await page.locator(`.full-player [data-testid=side-sheet-${tab}-tab-header]`).dispatchEvent('click')
    await page.mouse.move(8, 400)
    await settle(milliseconds)
  }

  const showSideSheetTab = async tab => {
    await page.getByTestId(`side-sheet-${tab}-tab-header`).first().click()
    await settle()
  }

  return { page, settle, goTo, waitUntilPlaying, playFeaturedSong, openFullPlayer, showFullPlayerTab, showSideSheetTab }
}

const joinAsGuest = async ({ page, settle, waitUntilPlaying }) => {
  await page.getByPlaceholder('How the others see you').fill('Bea')
  await page.getByRole('button', { name: 'Join' }).click()
  await waitUntilPlaying()
  await settle(TOAST_MS)
}

/**
 * Each session is one browser window, on one scenario of the mocked server. Its shots run in order and
 * build on each other: a song started for one keeps playing in the next.
 */
const sessions = [
  {
    ...DESKTOP,
    scenario: scenarios.library,
    start: '/home',
    shots: [
      [
        'home',
        async ({ playFeaturedSong, goTo }) => {
          await playFeaturedSong()
          await goTo('/home')
        },
      ],
      ['albums', ({ goTo }) => goTo('/albums')],
      ['artist', ({ goTo }) => goTo(`/artists/${artistNamed('Neon Harbour').id}`)],
      [
        'album-with-lyrics',
        async ({ goTo, showSideSheetTab }) => {
          await goTo(`/albums/${albumNamed('Chrome Tides').id}`)
          await showSideSheetTab('lyrics')
        },
      ],
      ['audio-features-side-sheet', ({ showSideSheetTab }) => showSideSheetTab('audiofeatures')],
      [
        'songs',
        async ({ goTo, showSideSheetTab }) => {
          await showSideSheetTab('audiofeatures')
          await goTo('/songs')
        },
      ],
      [
        'smart-playlist-rules',
        async ({ page, goTo, settle }) => {
          await goTo(`/playlists/${playlistNamed('High Energy').id}`)
          await page.locator('header').getByRole('button', { name: 'More Actions' }).first().click()
          await page.getByText('Edit…').click()
          await page.getByText('Rules', { exact: true }).click()
          await settle()
        },
      ],
      [
        'statistics',
        async ({ page, goTo, settle }) => {
          await page.getByRole('button', { name: 'Cancel' }).click()
          await goTo('/statistics')
          await settle(1500)
        },
      ],
      ['static-jams', ({ goTo }) => goTo('/settings/static-jams')],
      [
        'full-player',
        async ({ goTo, openFullPlayer }) => {
          await goTo('/home')
          await openFullPlayer()
        },
      ],
      ['full-player-lyrics', ({ showFullPlayerTab }) => showFullPlayerTab('lyrics')],
      ['full-player-queue', ({ showFullPlayerTab }) => showFullPlayerTab('queue')],
      ['full-player-audio-features', ({ showFullPlayerTab }) => showFullPlayerTab('audiofeatures')],
      ['full-player-visualizer', ({ showFullPlayerTab }) => showFullPlayerTab('visualizer', 5000)],
    ],
  },
  {
    ...DESKTOP,
    scenario: scenarios.spanish,
    start: '/home',
    shots: [
      [
        'spanish-home',
        async ({ playFeaturedSong, goTo }) => {
          await playFeaturedSong()
          await goTo('/home')
        },
      ],
      ['spanish-preferences', ({ goTo }) => goTo('/settings/preferences')],
    ],
  },
  {
    ...DESKTOP,
    scenario: scenarios.jamHost,
    start: '/jam',
    shots: [
      [
        'jam-host',
        async ({ waitUntilPlaying, settle }) => {
          await waitUntilPlaying()
          await settle(2500)
        },
      ],
      ['jam-shared-queue', ({ goTo }) => goTo('/queue')],
      [
        'jam-full-player',
        async ({ openFullPlayer, showFullPlayerTab }) => {
          await openFullPlayer()
          await showFullPlayerTab('jam')
        },
      ],
    ],
  },
  {
    ...DESKTOP,
    scenario: scenarios.visitor,
    signedIn: false,
    start: '/jam/s/midnight-radio',
    shots: [
      ['guest-join', ({ settle }) => settle()],
      ['guest-jam', joinAsGuest],
      ['guest-queue', ({ goTo }) => goTo('/queue')],
    ],
  },
  {
    ...PHONE,
    scenario: scenarios.library,
    start: '/home',
    shots: [
      [
        'phone-home',
        async ({ playFeaturedSong, goTo }) => {
          await playFeaturedSong()
          await goTo('/home')
        },
      ],
      ['phone-full-player', ({ openFullPlayer }) => openFullPlayer()],
      ['phone-lyrics', ({ showFullPlayerTab }) => showFullPlayerTab('lyrics')],
    ],
  },
  {
    ...PHONE,
    scenario: scenarios.visitor,
    signedIn: false,
    start: '/jam/s/midnight-radio',
    shots: [
      ['phone-guest-join', ({ settle }) => settle()],
      ['phone-guest-jam', joinAsGuest],
    ],
  },
]

const wanted = ({ shots }) => !onlyShot || shots.some(([name]) => name === onlyShot)

const runSession = async (browser, { shots, start, ...stageOptions }) => {
  const stage = await openStage(browser, stageOptions)
  const director = directorOf(stage)

  await stage.visit(start)
  await director.settle()

  for (const [name, direct] of shots) {
    await direct(director)

    if (!onlyShot || name === onlyShot) {
      await stage.page.screenshot({ path: join(outputDir, `${name}.png`) })
      console.log(`✓ ${name}`)
    }
  }

  const complaints = [...new Set([...stage.api.unhandled.map(request => `not mocked: ${request}`), ...stage.problems])]

  complaints.forEach(complaint => console.warn(`  ! ${complaint.split('\n')[0]}`))

  await stage.close()
}

await mkdir(outputDir, { recursive: true })

const browser = await chromium.launch({
  args: [
    '--autoplay-policy=no-user-gesture-required',
    '--use-gl=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
})

try {
  for (const session of sessions.filter(wanted)) {
    await runSession(browser, session)
  }
} finally {
  await browser.close()
}
