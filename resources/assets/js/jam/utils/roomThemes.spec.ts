import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vite-plus/test'
import themes from '@/config/themes'

describe('room themes', () => {
  it('are the built-in themes the server accepts', () => {
    const source = readFileSync(`${import.meta.dirname}/../../../../../app/Jam/Enums/RoomTheme.php`, 'utf8')
    const acceptedIds = [...source.matchAll(/case \w+ = '([^']+)';/g)].map(([, id]) => id)

    expect(acceptedIds).toEqual(themes.map(({ id }) => id))
  })
})
