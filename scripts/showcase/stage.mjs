/**
 * Opens the built frontend in a browser whose every request is answered here: the page, its assets, the API,
 * the artwork, the audio and the WebSocket. Nothing reaches a Koel server.
 */

import { readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { renderArtwork } from './artwork.mjs'
import { renderWav } from './audio.mjs'
import { library } from './library.mjs'
import { createMockApi } from './mockApi.mjs'

export const ORIGIN = 'http://localhost'

const PUBLIC_DIR = resolve(import.meta.dirname, '../../public')
const API_TOKEN = 'showcase-token'

const CONTENT_TYPES = {
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
}

const KOEL_GLOBALS = {
  base_url: `${ORIGIN}/`,
  build: null,
  clean_urls: false,
  is_demo: false,
  pusher: { app_key: null, app_cluster: null },
  reverb: { app_key: 'showcase', host: 'localhost', port: 80, tls: false },
  branding: { name: 'Koel', logo: null, cover: null },
  gravatar: { url: `${ORIGIN}/showcase-art/avatars`, default: 'robohash' },
  mailer_configured: true,
  sso_providers: [],
  accepted_audio_extensions: ['mp3', 'flac', 'ogg', 'm4a', 'opus', 'wav'],
}

const renderPage = async () => {
  const manifest = JSON.parse(await readFile(join(PUBLIC_DIR, 'build/manifest.json'), 'utf8'))
  const entry = manifest['resources/assets/js/app.ts']
  const stylesheets = (entry.css ?? []).map(file => `<link rel="stylesheet" href="/build/${file}">`).join('\n')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <title>Koel</title>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/css/layer-order.css">
  ${stylesheets}
  <script>window.global = window</script>
</head>
<body class="text-k-fg-70">
<div id="app"></div>
<script>window.KOEL = ${JSON.stringify(KOEL_GLOBALS)}</script>
<script type="module" src="/build/${entry.file}"></script>
</body>
</html>`
}

const songLengthOf = pathname => {
  const songId = pathname.match(/([0-9a-f-]{36})\.wav$/)?.[1]

  return library.songs.find(song => song.id === songId)?.length ?? 180
}

const fulfillStaticFile = async (route, pathname) => {
  try {
    const body = await readFile(join(PUBLIC_DIR, pathname))

    await route.fulfill({ body, contentType: CONTENT_TYPES[extname(pathname)] ?? 'application/octet-stream' })
  } catch {
    await route.fulfill({ status: 404, body: '' })
  }
}

/** Honors range requests: without them, the browser can't seek to where a Jam is. */
const fulfillAudio = async (route, wav) => {
  const range = (await route.request().headerValue('range'))?.match(/bytes=(\d+)-(\d*)/)
  const headers = { 'Accept-Ranges': 'bytes' }

  if (!range) {
    await route.fulfill({ contentType: 'audio/wav', headers, body: wav })

    return
  }

  const start = Number(range[1])
  const end = range[2] ? Number(range[2]) : wav.length - 1

  await route.fulfill({
    status: 206,
    contentType: 'audio/wav',
    headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${wav.length}` },
    body: wav.subarray(start, end + 1),
  })
}

const parseBody = request => {
  try {
    return request.postDataJSON()
  } catch {
    return null
  }
}

const routeRequests = async (context, api, page) => {
  await context.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())

    if (url.origin !== ORIGIN) {
      await route.abort()

      return
    }

    if (url.pathname.startsWith('/api/')) {
      const { status, body } = api.handle(request.method(), url, parseBody(request))

      await route.fulfill({
        status,
        contentType: 'application/json',
        body: body === null ? '' : JSON.stringify(body),
      })

      return
    }

    if (url.pathname.startsWith('/showcase-art/')) {
      await route.fulfill({ contentType: 'image/svg+xml', body: renderArtwork(url.pathname) ?? '' })

      return
    }

    if (url.pathname.startsWith('/showcase-audio/')) {
      await fulfillAudio(route, renderWav(songLengthOf(url.pathname)))

      return
    }

    if (url.pathname === '/') {
      await route.fulfill({ contentType: 'text/html', body: page })

      return
    }

    await fulfillStaticFile(route, url.pathname)
  })
}

/**
 * Speaks enough of the Pusher protocol for Laravel Echo to connect, and to find the Jam's members in its
 * presence channel.
 */
const routeWebSocket = async (context, scenario) => {
  const members = scenario.jam?.session.participants ?? []

  const presenceData = () => ({
    presence: {
      count: members.length,
      ids: members.map(member => member.id),
      hash: Object.fromEntries(members.map(({ id, name, avatar }) => [id, { id, name, avatar }])),
    },
  })

  await context.routeWebSocket(/\/app\//, socket => {
    const send = (event, data, channel) => socket.send(JSON.stringify({ event, channel, data: JSON.stringify(data) }))

    send('pusher:connection_established', { socket_id: '2026.1218', activity_timeout: 120 })

    socket.onMessage(message => {
      const { event, data } = JSON.parse(message)

      if (event === 'pusher:ping') {
        send('pusher:pong', {})
      }

      if (event === 'pusher:subscribe') {
        const isPresence = data.channel.startsWith('presence-')

        send('pusher_internal:subscription_succeeded', isPresence ? presenceData() : {}, data.channel)
      }
    })
  })
}

/**
 * @param browser A Playwright browser
 * @param options.viewport The size of the window
 * @param options.scenario What the mocked server holds for this session (see `createMockApi`)
 * @param options.storage Extra local storage entries, set before the app starts
 * @param options.signedIn Whether the session starts with a user's API token
 */
export const openStage = async (
  browser,
  { viewport, scenario = {}, storage = {}, signedIn = true, mobile = false },
) => {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: mobile ? 2 : 1.5,
    isMobile: mobile,
    hasTouch: mobile,
    colorScheme: 'dark',
    locale: 'en-US',
    timezoneId: 'UTC',
  })

  const api = createMockApi(scenario)
  const entries = { ...(signedIn ? { 'api-token': API_TOKEN, 'audio-token': API_TOKEN } : {}), ...storage }

  await context.addInitScript(storageEntries => {
    for (const [key, value] of Object.entries(storageEntries)) {
      localStorage.setItem(key, JSON.stringify(value))
    }
  }, entries)

  await routeRequests(context, api, await renderPage())
  await routeWebSocket(context, scenario)

  const page = await context.newPage()
  const problems = []

  page.on('pageerror', error => problems.push(`page error: ${error.message}`))
  page.on('console', message => message.type() === 'error' && problems.push(`console: ${message.text()}`))

  return {
    page,
    api,
    problems,
    visit: async hash => {
      await page.goto(`${ORIGIN}/#${hash}`)
      await page.waitForLoadState('load')
    },
    close: () => context.close(),
  }
}
