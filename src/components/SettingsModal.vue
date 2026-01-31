<script setup lang="ts">
import { ref, computed } from 'vue'
import { useSettings, modelOptions, type AIModel } from '../stores/settings'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
}>()

const { settings, setModel, setApiKey } = useSettings()

const localModel = ref<AIModel>(settings.value.model)
const localApiKey = ref(settings.value.apiKey)
const showApiKey = ref(false)

const isOpen = computed({
  get: () => props.open,
  set: (value) => emit('update:open', value)
})

function handleSave() {
  setModel(localModel.value)
  setApiKey(localApiKey.value)
  isOpen.value = false
}

function handleCancel() {
  // Reset to current settings
  localModel.value = settings.value.model
  localApiKey.value = settings.value.apiKey
  isOpen.value = false
}

// Sync local state when modal opens
function onOpenChange(open: boolean) {
  if (open) {
    localModel.value = settings.value.model
    localApiKey.value = settings.value.apiKey
  }
  isOpen.value = open
}

const selectedModelInfo = computed(() => {
  return modelOptions.find(m => m.value === localModel.value)
})

const radioItems = computed(() => {
  return modelOptions.map(m => ({
    value: m.value,
    label: m.label,
    description: m.description
  }))
})
</script>

<template>
  <UModal :open="isOpen" @update:open="onOpenChange">
    <template #content>
      <UCard>
        <template #header>
          <div class="flex items-center gap-2">
            <span class="i-lucide-settings text-lg"></span>
            <span class="font-semibold">AI Model Settings</span>
          </div>
        </template>

        <div class="space-y-6">
          <!-- Model Selection -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              AI Model Provider
            </label>
            <URadioGroup
              v-model="localModel"
              :items="radioItems"
              value-key="value"
              label-key="label"
              description-key="description"
            />
          </div>

          <!-- API Key Input -->
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              API Key for {{ selectedModelInfo?.label || 'selected model' }}
            </label>
            <div class="relative">
              <UInput
                v-model="localApiKey"
                :type="showApiKey ? 'text' : 'password'"
                placeholder="Enter your API key"
                class="w-full pr-10"
              />
              <button
                type="button"
                class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                @click="showApiKey = !showApiKey"
              >
                <span :class="showApiKey ? 'i-lucide-eye-off' : 'i-lucide-eye'" class="text-lg"></span>
              </button>
            </div>
            <p class="mt-1 text-xs text-gray-500">
              Your API key is stored locally in your browser and sent securely with each request.
            </p>
          </div>

          <!-- Info Box -->
          <UAlert
            color="info"
            icon="i-lucide-info"
            title="API Key Required"
            description="You need to provide your own API key for the selected model. Get your key from the provider's website."
          />
        </div>

        <template #footer>
          <div class="flex justify-end gap-3">
            <UButton color="neutral" variant="ghost" @click="handleCancel">
              Cancel
            </UButton>
            <UButton color="primary" @click="handleSave">
              Save Settings
            </UButton>
          </div>
        </template>
      </UCard>
    </template>
  </UModal>
</template>
