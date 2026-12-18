/**
 * Covers, artist pictures and avatars for the showcase, drawn as SVG from a seed. Nothing here is real artwork.
 */

import { library } from './library.mjs'

const hash = text => {
  let value = 2166136261

  for (const character of text) {
    value = Math.imul(value ^ character.codePointAt(0), 16777619) >>> 0
  }

  return value
}

const GOLDEN_ANGLE = 137.5

/** Ids that end in a number get evenly spread hues and take turns with the compositions. */
const seedOf = text => {
  const trailingNumber = text.match(/(\d+)$/)?.[1]

  return trailingNumber ? Number(trailingNumber) : hash(text)
}

const palette = seed => {
  const hue = (seed * GOLDEN_ANGLE) % 360
  const accentHue = (hue + 150 + (hash(String(seed)) % 60)) % 360

  return {
    dark: `hsl(${hue} 55% 16%)`,
    base: `hsl(${hue} 60% 40%)`,
    light: `hsl(${(hue + 35) % 360} 75% 68%)`,
    accent: `hsl(${accentHue} 85% 70%)`,
  }
}

const sunOverWaves = ({ light, accent, dark }) => `
  <circle cx="300" cy="235" r="120" fill="${accent}" />
  <path d="M0 380 Q150 320 300 380 T600 380 V600 H0 Z" fill="${light}" opacity=".85" />
  <path d="M0 450 Q150 390 300 450 T600 450 V600 H0 Z" fill="${dark}" opacity=".7" />`

const stripes = ({ light, accent }) => `
  <g transform="rotate(-24 300 300)">
    <rect x="-100" y="120" width="800" height="54" fill="${light}" />
    <rect x="-100" y="214" width="800" height="54" fill="${accent}" />
    <rect x="-100" y="308" width="800" height="54" fill="${light}" opacity=".7" />
    <rect x="-100" y="402" width="800" height="54" fill="${accent}" opacity=".5" />
  </g>`

const rings = ({ light, accent }) => `
  <g fill="none" stroke-width="26">
    <circle cx="300" cy="300" r="60" stroke="${accent}" />
    <circle cx="300" cy="300" r="130" stroke="${light}" />
    <circle cx="300" cy="300" r="200" stroke="${accent}" opacity=".6" />
    <circle cx="300" cy="300" r="270" stroke="${light}" opacity=".35" />
  </g>`

const peaks = ({ light, accent, dark }) => `
  <circle cx="440" cy="170" r="62" fill="${accent}" />
  <path d="M-20 520 L190 190 L330 420 L430 290 L640 560 V620 H-20 Z" fill="${light}" />
  <path d="M-20 600 L140 380 L280 540 L400 440 L640 620 Z" fill="${dark}" opacity=".75" />`

const horizon = ({ light, accent, dark }) => `
  <rect y="330" width="600" height="270" fill="${dark}" opacity=".8" />
  <circle cx="300" cy="330" r="150" fill="${accent}" />
  <rect y="330" width="600" height="270" fill="${dark}" />
  <g fill="${light}">
    <rect x="120" y="372" width="360" height="12" />
    <rect x="170" y="420" width="260" height="12" opacity=".75" />
    <rect x="215" y="468" width="170" height="12" opacity=".5" />
    <rect x="255" y="516" width="90" height="12" opacity=".3" />
  </g>`

const petals = ({ light, accent }) => `
  <g transform="translate(300 300)">
    ${[0, 45, 90, 135, 180, 225, 270, 315]
      .map(
        (angle, i) =>
          `<ellipse rx="70" ry="190" cy="-110" transform="rotate(${angle})" fill="${i % 2 ? light : accent}" opacity=".55" />`,
      )
      .join('')}
    <circle r="46" fill="#fff" opacity=".9" />
  </g>`

const COMPOSITIONS = [horizon, sunOverWaves, petals, stripes, peaks, rings]

const frame = (colors, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${colors.base}" />
      <stop offset="1" stop-color="${colors.dark}" />
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#background)" />
  ${body}
</svg>`

const renderCover = seedText => {
  const seed = seedOf(seedText)
  const colors = palette(seed)
  const composition = COMPOSITIONS[seed % COMPOSITIONS.length]

  return frame(colors, composition(colors))
}

const initials = name =>
  name
    .split(' ')
    .map(word => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

const renderPortrait = (seedText, name) => {
  const colors = palette(seedOf(seedText))

  return frame(
    colors,
    `<circle cx="300" cy="250" r="190" fill="${colors.light}" opacity=".35" />
     <text x="300" y="345" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="210" font-weight="700" fill="#fff">${initials(name)}</text>`,
  )
}

const renderers = {
  albums: id => renderCover(id),
  artists: id => renderPortrait(id, library.artists.find(candidate => candidate.id === id)?.name ?? '?'),
  avatars: id => renderPortrait(`avatar-${id}`, library.avatarNames.get(id) ?? '?'),
  playlists: id => renderCover(`playlist-${id}`),
  radio: id => renderCover(`radio-${id}`),
  rooms: id => renderCover(id),
}

/** Renders the image behind a `/showcase-art/{kind}/{id}.svg` URL, or null for an unknown kind. */
export const renderArtwork = pathname => {
  const [, kind, id] = pathname.match(/^\/showcase-art\/([a-z]+)\/(.+)\.svg$/) ?? []

  return renderers[kind]?.(id) ?? null
}
