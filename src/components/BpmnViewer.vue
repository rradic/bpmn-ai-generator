<script lang="ts">
import { defineComponent } from 'vue'
import BpmnJS from 'bpmn-js'

export default defineComponent({
  name: 'BpmnViewer',

  props: {
    xml: {
      type: String,
      default: ''
    }
  },

  emits: ['error', 'loaded'],

  data() {
    return {
      bpmnViewer: null as BpmnJS | null,
      isLoading: false,
      errorMessage: ''
    }
  },

  watch: {
    xml: {
      immediate: true,
      handler(newXml: string) {
        if (newXml) {
          this.loadDiagram(newXml)
        }
      }
    }
  },

  mounted() {
    this.initViewer()
  },

  beforeUnmount() {
    this.destroyViewer()
  },

  methods: {
    initViewer() {
      const container = this.$refs.bpmnContainer as HTMLElement
      if (!container) return

      this.bpmnViewer = new BpmnJS({
        container
      })

      if (this.xml) {
        this.loadDiagram(this.xml)
      }
    },

    async loadDiagram(xml: string) {
      if (!this.bpmnViewer) {
        this.initViewer()
      }

      if (!this.bpmnViewer) return

      this.isLoading = true
      this.errorMessage = ''

      try {
        await this.bpmnViewer.importXML(xml)
        const canvas = this.bpmnViewer.get('canvas') as any
        canvas.zoom('fit-viewport')
        this.$emit('loaded')
      } catch (err: any) {
        this.errorMessage = err.message || 'Failed to load BPMN diagram'
        this.$emit('error', err)
      } finally {
        this.isLoading = false
      }
    },

    destroyViewer() {
      if (this.bpmnViewer) {
        this.bpmnViewer.destroy()
        this.bpmnViewer = null
      }
    },

    async downloadSvg() {
      if (!this.bpmnViewer) return

      try {
        const { svg } = await this.bpmnViewer.saveSVG()
        const blob = new Blob([svg], { type: 'image/svg+xml' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'bpmn-diagram.svg'
        link.click()
        URL.revokeObjectURL(url)
      } catch (err) {
        console.error('Failed to export SVG:', err)
      }
    },

    async downloadXml() {
      if (!this.bpmnViewer) return

      try {
        const { xml } = await this.bpmnViewer.saveXML({ format: true })
        const blob = new Blob([xml], { type: 'application/xml' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'bpmn-diagram.bpmn'
        link.click()
        URL.revokeObjectURL(url)
      } catch (err) {
        console.error('Failed to export XML:', err)
      }
    },

    zoomIn() {
      if (!this.bpmnViewer) return
      const canvas = this.bpmnViewer.get('canvas') as any
      canvas.zoom(canvas.zoom() * 1.2)
    },

    zoomOut() {
      if (!this.bpmnViewer) return
      const canvas = this.bpmnViewer.get('canvas') as any
      canvas.zoom(canvas.zoom() / 1.2)
    },

    resetZoom() {
      if (!this.bpmnViewer) return
      const canvas = this.bpmnViewer.get('canvas') as any
      canvas.zoom('fit-viewport')
    }
  }
})
</script>

<template>
  <UCard class="h-full">
    <template #header>
      <div class="flex items-center justify-between">
        <h3 class="text-lg font-semibold">BPMN Diagram</h3>
        <div class="flex gap-2">
          <UButton
            icon="i-lucide-zoom-in"
            size="sm"
            color="neutral"
            variant="ghost"
            :disabled="!xml"
            @click="zoomIn"
          />
          <UButton
            icon="i-lucide-zoom-out"
            size="sm"
            color="neutral"
            variant="ghost"
            :disabled="!xml"
            @click="zoomOut"
          />
          <UButton
            icon="i-lucide-maximize"
            size="sm"
            color="neutral"
            variant="ghost"
            :disabled="!xml"
            @click="resetZoom"
          />
          <UButton
            icon="i-lucide-image"
            size="sm"
            color="neutral"
            variant="outline"
            :disabled="!xml"
            @click="downloadSvg"
          >
            SVG
          </UButton>
          <UButton
            icon="i-lucide-file-code"
            size="sm"
            color="neutral"
            variant="outline"
            :disabled="!xml"
            @click="downloadXml"
          >
            XML
          </UButton>
        </div>
      </div>
    </template>

    <div class="relative min-h-[450px] h-full">
      <div
        v-if="isLoading"
        class="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 z-10"
      >
        <UButton loading variant="ghost" size="lg">
          Loading diagram...
        </UButton>
      </div>

      <div
        v-if="errorMessage"
        class="absolute inset-0 flex items-center justify-center"
      >
        <div class="text-center text-red-500">
          <p class="font-medium">Error loading diagram</p>
          <p class="text-sm">{{ errorMessage }}</p>
        </div>
      </div>

      <div
        v-if="!xml && !isLoading && !errorMessage"
        class="absolute inset-0 flex items-center justify-center text-gray-400"
      >
        <div class="text-center">
          <p class="text-lg font-medium">No diagram to display</p>
          <p class="text-sm">Upload a PDF and click "Design" to generate a BPMN diagram</p>
        </div>
      </div>

      <div class="w-full h-full min-h-[450px]">
        <iframe class="w-full h-full min-h-[450px]" src="https://demo.bpmn.io/"/>
      </div>
    </div>
  </UCard>
</template>

<style>
/* Import BPMN.js styles */
@import 'bpmn-js/dist/assets/diagram-js.css';
@import 'bpmn-js/dist/assets/bpmn-js.css';
@import 'bpmn-js/dist/assets/bpmn-font/css/bpmn-embedded.css';

.bjs-container {
  width: 100%;
  height: 100%;
}
</style>