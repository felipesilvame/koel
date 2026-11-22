import { screen } from '@testing-library/vue'
import { describe, expect, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { preferenceStore } from '@/stores/preferenceStore'
import Component from './LanguagePreferenceRow.vue'

describe('languagePreferenceRow', () => {
  const h = createHarness()

  it('saves the chosen language as a preference', async () => {
    const setMock = h.mock(preferenceStore, 'set')
    h.render(Component)

    await h.user.selectOptions(screen.getByRole('combobox', { name: 'Display language' }), 'es')

    expect(setMock).toHaveBeenCalledWith('locale', 'es')
  })
})
