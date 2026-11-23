import type { StaticJam, StaticJamFormData, StaticJamPayload } from '@/jam/types'

export const DESCRIPTION_MAX_LENGTH = 256

const IMAGE_FIELDS = ['logo', 'og_image'] as const

export const emptyStaticJamFormData = (): StaticJamFormData => ({
  name: '',
  code: '',
  description: '',
  theme: null,
  logo: null,
  og_image: null,
  settings: {
    allow_guest_queue: true,
    allow_guest_control: false,
    allow_anonymous_guests: true,
    auto_pause_when_empty: true,
  },
})

/**
 * An image that stays as it is must be left out: what the form holds of it is its URL, not the image itself.
 */
export const toStaticJamPayload = (data: StaticJamFormData, original?: StaticJam): StaticJamPayload => {
  const payload: StaticJamPayload = {
    name: data.name.trim(),
    code: data.code.trim().toLowerCase() || null,
    description: data.description.trim() || null,
    theme: data.theme,
    settings: { ...data.settings },
  }

  for (const field of IMAGE_FIELDS) {
    if (data[field] !== (original?.[field] ?? null)) {
      payload[field] = data[field]
    }
  }

  return payload
}
