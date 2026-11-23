import { describe, expect, it } from 'vite-plus/test'
import { makeStaticJam } from '@/jam/__tests__/fixtures'
import { emptyStaticJamFormData, toStaticJamPayload } from '@/jam/utils/staticJamPayload'

describe('toStaticJamPayload', () => {
  it('tidies up what was typed', () => {
    const payload = toStaticJamPayload({
      ...emptyStaticJamFormData(),
      name: ' Midnight Radio ',
      code: ' Synthwave-FM ',
      description: '  ',
    })

    expect(payload).toMatchObject({ name: 'Midnight Radio', code: 'synthwave-fm', description: null })
  })

  it('lets the server make the code up when there is none', () => {
    expect(toStaticJamPayload({ ...emptyStaticJamFormData(), name: 'Lobby' }).code).toBeNull()
  })

  it('leaves out the images that stay, and sends the ones that change', () => {
    const original = makeStaticJam({ logo: 'https://example.com/logo.webp', og_image: 'https://example.com/og.webp' })
    const formData = {
      ...emptyStaticJamFormData(),
      name: original.name,
      logo: original.logo,
      og_image: '',
    }

    const payload = toStaticJamPayload(formData, original)

    expect(payload).not.toHaveProperty('logo')
    expect(payload.og_image).toBe('')
  })
})
