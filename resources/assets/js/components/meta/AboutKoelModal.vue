<template>
  <div
    v-koel-focus
    class="about text-center max-w-[480px] overflow-hidden relative"
    data-testid="about-koel"
    tabindex="0"
    @keydown.esc="close"
  >
    <main class="p-6">
      <div class="mb-4">
        <img :alt="t('common.logo')" class="inline-block" :src="logo" width="128" />
      </div>

      <div class="current-version">
        {{ appName }} {{ currentVersion }}
        <i18n-t keypath="nav.about.edition" scope="global" tag="span">
          <template #edition>
            <span v-if="isPlus" class="badge">Plus</span>
            <span v-else>{{ t('nav.about.community') }}</span>
          </template>
        </i18n-t>
        <p v-if="isPlus" class="plus-badge">
          {{ t('nav.about.licensed_to', { name: license.customerName, email: license.customerEmail }) }}
          <br />
          <i18n-t keypath="nav.about.license_key" scope="global">
            <template #key>
              <span class="key font-mono">{{ license.shortKey }}</span>
            </template>
          </i18n-t>
        </p>

        <template v-else>
          <p v-if="currentUserCan.manageSettings()" class="py-3">
            <!-- close the modal first to prevent it from overlapping Lemonsqueezy's overlay -->
            <BtnUpgradeToPlus class="w-auto! inline-block px-6!" @click.prevent="showPlusModal" />
          </p>
        </template>
      </div>

      <p v-if="shouldNotifyNewVersion" data-testid="new-version-about">
        <a :href="latestVersionReleaseUrl" target="_blank">
          {{ t('nav.about.new_version', { app: appName, version: latestVersion }) }}
        </a>
      </p>

      <i18n-t
        v-if="!hasCustomBranding"
        keypath="nav.about.made_by"
        scope="global"
        tag="p"
        class="author"
        data-testid="about-author"
      >
        <template #author>
          <a href="https://github.com/phanan" rel="noopener" target="_blank">Phan An</a>
        </template>
        <template #contributors>
          <a href="https://github.com/koel/koel/graphs/contributors" rel="noopener" target="_blank">{{
            t('nav.about.contributors')
          }}</a>
        </template>
      </i18n-t>

      <CreditsBlock v-if="isDemo" />

      <i18n-t v-if="!isPlus" keypath="nav.about.support" scope="global" tag="p">
        <template #github>
          <a href="https://github.com/users/phanan/sponsorship" rel="noopener" target="_blank">GitHub Sponsors</a>
        </template>
        <template #opencollective>
          <a href="https://opencollective.com/koel" rel="noopener" target="_blank">OpenCollective</a>
        </template>
      </i18n-t>
    </main>

    <footer>
      <Btn variant="neutral" data-testid="close-modal-btn" rounded @click.prevent="close">{{
        t('common.actions.close')
      }}</Btn>
    </footer>
  </div>
</template>

<script lang="ts" setup>
import { t } from '@/i18n'
import { defineAsyncComponent } from '@/utils/helpers'
import { useKoelPlus } from '@/composables/useKoelPlus'
import { useNewVersionNotification } from '@/composables/useNewVersionNotification'
import { usePolicies } from '@/composables/usePolicies'
import { useBranding } from '@/composables/useBranding'
import { useModal } from '@/composables/useModal'

import Btn from '@/components/ui/form/Btn.vue'
import BtnUpgradeToPlus from '@/components/koel-plus/BtnUpgradeToPlus.vue'
import CreditsBlock from '@/components/meta/CreditsBlock.vue'

const KoelPlusModal = defineAsyncComponent(() => import('@/components/koel-plus/KoelPlusModal.vue'))

const emit = defineEmits<{ (e: 'close'): void }>()
const { name: appName, logo, hasCustomBranding } = useBranding()
const { shouldNotifyNewVersion, currentVersion, latestVersion, latestVersionReleaseUrl } = useNewVersionNotification()

const { isPlus, license } = useKoelPlus()
const { currentUserCan } = usePolicies()
const { openModal } = useModal()

const close = () => emit('close')

const showPlusModal = () => openModal<'KOEL_PLUS'>(KoelPlusModal)

const isDemo = window.KOEL.is_demo
</script>

<style lang="postcss" scoped>
@reference '@css/app.pcss';
p {
  @apply mx-0 my-3;
}

a {
  @apply text-k-fg hover:text-k-highlight;
}

.plus-badge {
  .key {
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-image: linear-gradient(97.78deg, #c62be8 17.5%, #671ce4 113.39%);
  }
}
</style>
