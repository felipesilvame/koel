import { createApp } from 'vue'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import 'nouislider/distribute/nouislider.min.css'
import '@/../css/remote.pcss'
import { restoreRememberedLocale } from '@/i18n/deviceLocale'
import App from './App.vue'

await restoreRememberedLocale()

createApp(App).component('Icon', FontAwesomeIcon).mount('#app')
