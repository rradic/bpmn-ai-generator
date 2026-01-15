<script lang="ts">
import { defineComponent } from 'vue'
import BpmnModeler from 'bpmn-js/lib/Modeler'

// Default empty BPMN diagram
const DEFAULT_DIAGRAM = `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  id="Definitions_1"
                  targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="true">
    <bpmn:startEvent id="StartEvent_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="StartEvent_1_di" bpmnElement="StartEvent_1">
        <dc:Bounds x="180" y="160" width="36" height="36" />
      </bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`

export default defineComponent({
  name: 'BpmnModeler',

  props: {
    xml: {
      type: String,
      default: ''
    }
  },

  emits: ['error', 'loaded', 'changed', 'update:xml'],

  data() {
    return {
      modeler: null as BpmnModeler | null,
      isLoading: false,
      errorMessage: '',
      isDragging: false,
      hasChanges: false,
      resizeObserver: null as ResizeObserver | null
    }
  },

  watch: {
    xml: {
      immediate: false,
      handler(newXml: string) {
        if (newXml && this.modeler) {
          this.loadDiagram(newXml)
        }
      }
    }
  },

  mounted() {
    this.initModeler()
    this.setupDropZone()
    this.setupResizeObserver()
  },

  beforeUnmount() {
    this.destroyModeler()
    this.destroyResizeObserver()
  },

  methods: {
    initModeler() {
      const container = this.$refs.bpmnContainer as HTMLElement
      if (!container) return

      this.modeler = new BpmnModeler({
        container,
        keyboard: {
          bindTo: document
        }
      })

      // Listen for changes
      this.modeler.on('commandStack.changed', () => {
        this.hasChanges = true
        this.$emit('changed')
        this.emitCurrentXml()
      })

      // Load initial diagram
      if (this.xml) {
        this.loadDiagram(this.xml)
      } else {
        this.loadDiagram(DEFAULT_DIAGRAM)
      }
    },

    async emitCurrentXml() {
      if (!this.modeler) return
      try {
        const { xml } = await this.modeler.saveXML({ format: true })
        this.$emit('update:xml', xml)
      } catch (err) {
        console.error('Failed to get current XML:', err)
      }
    },

    setupDropZone() {
      const dropZone = this.$refs.dropZone as HTMLElement
      if (!dropZone) return

      dropZone.addEventListener('dragover', this.handleDragOver)
      dropZone.addEventListener('dragleave', this.handleDragLeave)
      dropZone.addEventListener('drop', this.handleDrop)
    },

    setupResizeObserver() {
      const container = this.$refs.bpmnContainer as HTMLElement
      if (!container) return

      this.resizeObserver = new ResizeObserver(() => {
        // Debounce the resize handling
        if (this.modeler) {
          const canvas = this.modeler.get('canvas') as any
          if (canvas) {
            canvas.zoom('fit-viewport')
          }
        }
      })

      this.resizeObserver.observe(container)
    },

    destroyResizeObserver() {
      if (this.resizeObserver) {
        this.resizeObserver.disconnect()
        this.resizeObserver = null
      }
    },

    handleDragOver(e: DragEvent) {
      e.preventDefault()
      e.stopPropagation()
      this.isDragging = true
    },

    handleDragLeave(e: DragEvent) {
      e.preventDefault()
      e.stopPropagation()
      this.isDragging = false
    },

    async handleDrop(e: DragEvent) {
      e.preventDefault()
      e.stopPropagation()
      this.isDragging = false

      const files = e.dataTransfer?.files
      if (!files || files.length === 0) return

      const file = files[0]
      if (!file.name.endsWith('.bpmn') && !file.name.endsWith('.xml')) {
        this.errorMessage = 'Please drop a .bpmn or .xml file'
        return
      }

      try {
        const xml = await this.readFile(file)
        await this.loadDiagram(xml)
      } catch (err: any) {
        this.errorMessage = err.message || 'Failed to load dropped file'
      }
    },

    readFile(file: File): Promise<string> {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = (e) => resolve(e.target?.result as string)
        reader.onerror = () => reject(new Error('Failed to read file'))
        reader.readAsText(file)
      })
    },

    async loadDiagram(xml: string) {
      if (!this.modeler) {
        this.initModeler()
      }

      if (!this.modeler) return

      this.isLoading = true
      this.errorMessage = ''

      try {
        await this.modeler.importXML(xml)

        // Use nextTick and small delay to ensure container is properly sized
        this.$nextTick(() => {
          setTimeout(() => {
            if (this.modeler) {
              const canvas = this.modeler.get('canvas') as any
              canvas.zoom('fit-viewport')
            }
          }, 100)
        })

        this.hasChanges = false
        this.$emit('loaded')
      } catch (err: any) {
        this.errorMessage = err.message || 'Failed to load BPMN diagram'
        this.$emit('error', err)
      } finally {
        this.isLoading = false
      }
    },

    destroyModeler() {
      if (this.modeler) {
        this.modeler.destroy()
        this.modeler = null
      }
    },

    async downloadSvg() {
      if (!this.modeler) return

      try {
        const { svg } = await this.modeler.saveSVG()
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
      if (!this.modeler) return

      try {
        const { xml } = await this.modeler.saveXML({ format: true })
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
      if (!this.modeler) return
      const canvas = this.modeler.get('canvas') as any
      canvas.zoom(canvas.zoom() * 1.2)
    },

    zoomOut() {
      if (!this.modeler) return
      const canvas = this.modeler.get('canvas') as any
      canvas.zoom(canvas.zoom() / 1.2)
    },

    resetZoom() {
      if (!this.modeler) return
      const canvas = this.modeler.get('canvas') as any
      canvas.zoom('fit-viewport')
    },

    undo() {
      if (!this.modeler) return
      const commandStack = this.modeler.get('commandStack') as any
      commandStack.undo()
    },

    redo() {
      if (!this.modeler) return
      const commandStack = this.modeler.get('commandStack') as any
      commandStack.redo()
    },

    createNew() {
      this.loadDiagram(DEFAULT_DIAGRAM)
    },

    async handleFileInput(event: Event) {
      const input = event.target as HTMLInputElement
      const file = input.files?.[0]
      if (!file) return

      try {
        const xml = await this.readFile(file)
        await this.loadDiagram(xml)
      } catch (err: any) {
        this.errorMessage = err.message || 'Failed to load file'
      }

      // Reset input
      input.value = ''
    }
  }
})
</script>

<template>
  <UCard class="bpmn-card">
    <template #header>
      <div class="flex items-center justify-between flex-wrap gap-2">
        <h3 class="text-lg font-semibold">BPMN Modeler</h3>
        <div class="flex gap-1 flex-wrap">
          <!-- File operations -->
          <UButton
            icon="i-lucide-file-plus"
            size="sm"
            color="neutral"
            variant="ghost"
            title="New diagram"
            @click="createNew"
          />
          <label class="inline-flex">
            <UButton
              icon="i-lucide-folder-open"
              size="sm"
              color="neutral"
              variant="ghost"
              title="Open file"
              as="span"
            />
            <input
              type="file"
              accept=".bpmn,.xml"
              class="hidden"
              @change="handleFileInput"
            />
          </label>

          <div class="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1"></div>

          <!-- Edit operations -->
          <UButton
            icon="i-lucide-undo"
            size="sm"
            color="neutral"
            variant="ghost"
            title="Undo"
            @click="undo"
          />
          <UButton
            icon="i-lucide-redo"
            size="sm"
            color="neutral"
            variant="ghost"
            title="Redo"
            @click="redo"
          />

          <div class="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1"></div>

          <!-- Zoom operations -->
          <UButton
            icon="i-lucide-zoom-in"
            size="sm"
            color="neutral"
            variant="ghost"
            title="Zoom in"
            @click="zoomIn"
          />
          <UButton
            icon="i-lucide-zoom-out"
            size="sm"
            color="neutral"
            variant="ghost"
            title="Zoom out"
            @click="zoomOut"
          />
          <UButton
            icon="i-lucide-maximize"
            size="sm"
            color="neutral"
            variant="ghost"
            title="Fit to viewport"
            @click="resetZoom"
          />

          <div class="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1"></div>

          <!-- Export operations -->
          <UButton
            icon="i-lucide-image"
            size="sm"
            color="neutral"
            variant="outline"
            title="Export SVG"
            @click="downloadSvg"
          >
            SVG
          </UButton>
          <UButton
            icon="i-lucide-file-code"
            size="sm"
            color="neutral"
            variant="outline"
            title="Export BPMN"
            @click="downloadXml"
          >
            BPMN
          </UButton>
        </div>
      </div>
    </template>

    <div
      ref="dropZone"
      class="bpmn-drop-zone"
      :class="{ 'ring-2 ring-primary ring-dashed bg-primary/5': isDragging }"
    >
      <!-- Loading overlay -->
      <div
        v-if="isLoading"
        class="absolute inset-0 flex items-center justify-center bg-white/80 dark:bg-gray-900/80 z-10"
      >
        <UButton loading variant="ghost" size="lg">
          Loading diagram...
        </UButton>
      </div>

      <!-- Error message -->
      <div
        v-if="errorMessage"
        class="absolute top-2 left-2 right-2 z-20"
      >
        <div class="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-2 rounded text-sm">
          {{ errorMessage }}
          <button class="ml-2 font-bold" @click="errorMessage = ''">&times;</button>
        </div>
      </div>

      <!-- Drag & drop overlay -->
      <div
        v-if="isDragging"
        class="absolute inset-0 flex items-center justify-center bg-primary/10 z-10 pointer-events-none"
      >
        <div class="text-center">
          <p class="text-lg font-medium text-primary">Drop BPMN/XML file here</p>
        </div>
      </div>

      <!-- BPMN Container -->
      <div ref="bpmnContainer" class="bpmn-container"></div>
    </div>

    <template #footer>
      <div class="flex items-center justify-between text-sm text-gray-500">
        <span>Drag & drop .bpmn or .xml files to import</span>
        <span v-if="hasChanges" class="text-orange-500">Unsaved changes</span>
      </div>
    </template>
  </UCard>
</template>

<style>
/* Import BPMN.js Modeler styles */
@import 'bpmn-js/dist/assets/diagram-js.css';
@import 'bpmn-js/dist/assets/bpmn-js.css';
@import 'bpmn-js/dist/assets/bpmn-font/css/bpmn-embedded.css';

/* Card container */
.bpmn-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
}

/* Drop zone wrapper */
.bpmn-drop-zone {
  position: relative;
  width: 100%;
  height: 60vh;
  min-height: 400px;
  max-height: 800px;
  overflow: hidden;
  box-sizing: border-box;
}

/* BPMN container - must have explicit dimensions */
.bpmn-container {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  box-sizing: border-box;
  overflow: hidden;
}

/* Override bpmn-js container styles */
.bpmn-container .bjs-container {
  width: 100% !important;
  height: 100% !important;
  overflow: hidden !important;
}

.bpmn-container .djs-container {
  width: 100% !important;
  height: 100% !important;
  overflow: hidden !important;
}

/* Hide powered by badge */
.bjs-powered-by {
  display: none !important;
}

/* Ensure canvas is properly contained */
.bpmn-container .djs-container svg {
  display: block;
}

/* Palette positioning fix */
.bpmn-container .djs-palette {
  top: 10px;
  left: 10px;
}
</style>