import { screen } from '@testing-library/vue'
import { afterEach, describe, it } from 'vite-plus/test'
import { createHarness } from '@/__tests__/TestHarness'
import { setAppLocale } from '@/i18n'
import SearchForm from '@/components/ui/SearchForm.vue'
import SettingsScreen from '@/components/screens/SettingsScreen.vue'

describe('switching languages', () => {
  const h = createHarness({ authenticated: true })

  afterEach(async () => await setAppLocale('en'))

  it('relabels the settings that are already open', async () => {
    h.render(SettingsScreen)
    screen.getByRole('tab', { name: 'Preferences' })

    await setAppLocale('es')
    await h.tick()

    screen.getByRole('tab', { name: 'Preferencias' })
  })

  it('relabels what stays on screen all the time', async () => {
    h.render(SearchForm)
    screen.getByPlaceholderText('Press F to search')

    await setAppLocale('es')
    await h.tick()

    screen.getByPlaceholderText('Presiona F para buscar')
  })
})
