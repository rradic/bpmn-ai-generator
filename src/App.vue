<script lang="ts">
import { defineComponent } from 'vue'
import { useColorMode } from '@vueuse/core'
import SettingsModal from './components/SettingsModal.vue'
import { useSettings, modelOptions } from './stores/settings'

export default defineComponent({
  name: 'App',
  components: {
    SettingsModal
  },
  setup() {
    const { settings } = useSettings()
    return { settings, modelOptions }
  },
  data() {
    return {
      navItems: [
        { label: 'BPMN Designer', to: '/', icon: 'i-lucide-workflow' },
        { label: 'Process Optimization', to: '/optimization', icon: 'i-lucide-bar-chart-3' }
      ],
      settingsOpen: false
    }
  },
  computed: {
    currentModelLabel(): string {
      const model = this.modelOptions.find(m => m.value === this.settings.model)
      return model?.label || 'Select Model'
    },
    hasApiKey(): boolean {
      return !!this.settings.apiKey
    }
  },
  mounted() {
    const colorMode = useColorMode()
    colorMode.value = 'light'
  }
})
</script>

<template>
  <UApp>
    <!-- Navigation Bar -->
    <nav class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <div class="mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-14">
          <div class="flex items-center gap-6">
            <span class="text-lg font-bold text-primary">PVI BPMN</span>
            <div class="flex items-center gap-1">
              <router-link
                v-for="item in navItems"
                :key="item.to"
                :to="item.to"
                class="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors"
                :class="$route.path === item.to
                  ? 'bg-primary/10 text-primary'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'"
              >
                <span :class="item.icon"></span>
                {{ item.label }}
              </router-link>
            </div>
          </div>

          <!-- Settings Button -->
          <div class="flex items-center gap-3">
            <div class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span class="i-lucide-brain text-lg"></span>
              <span>{{ currentModelLabel }}</span>
              <span
                v-if="hasApiKey"
                class="i-lucide-check-circle text-green-500"
                title="API key configured"
              ></span>
              <span
                v-else
                class="i-lucide-alert-circle text-amber-500"
                title="No API key configured"
              ></span>
            </div>
            <UButton
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-settings"
              @click="settingsOpen = true"
            >
              Settings
            </UButton>
          </div>
        </div>
      </div>
    </nav>

    <RouterView />

    <!-- Settings Modal -->
    <SettingsModal v-model:open="settingsOpen" />
  </UApp>
</template>

<style scoped></style>