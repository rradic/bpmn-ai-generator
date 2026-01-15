<script lang="ts">
import { defineComponent } from 'vue'
import BpmnModeler from '@/components/BpmnModeler.vue'
import { analyzePdf, generateBpmn } from '@/services/api'

export default defineComponent({
  name: 'PdfUploadPage',

  components: {
    BpmnModeler
  },

  data() {
    return {
      // PDF related
      pdfFile: null as File | null,
      pdfUrl: '',
      extractedText: '',

      // BPMN related
      bpmnXml: '',

      // UI state
      isUploading: false,
      isDesigning: false,
      uploadError: '',
      designError: ''
    }
  },

  computed: {
    canDesign(): boolean {
      return !!this.extractedText && !this.isDesigning
    }
  },
  mounted() {
    this.handleDesign()
  },
  methods: {
    handleFileChange(file: File | null) {
      this.pdfFile = file
      this.uploadError = ''
      this.extractedText = ''
      this.bpmnXml = ''

      if (file) {
        // Create object URL for PDF preview
        if (this.pdfUrl) {
          URL.revokeObjectURL(this.pdfUrl)
        }
        this.pdfUrl = URL.createObjectURL(file)

        // Auto-upload when file is selected
        this.uploadPdf()
      } else {
        if (this.pdfUrl) {
          URL.revokeObjectURL(this.pdfUrl)
          this.pdfUrl = ''
        }
      }
    },

    async uploadPdf() {
      if (!this.pdfFile) return

      this.isUploading = true
      this.uploadError = ''

      try {
        const response = await analyzePdf(this.pdfFile)
        this.extractedText = response.processLogic
        console.log(response)
      } catch (err: any) {
        this.uploadError = err.message || 'Failed to upload PDF'
        // For demo purposes, set some placeholder text
        this.extractedText = `[Demo Mode] PDF uploaded: ${this.pdfFile.name}\n\nThis is placeholder text. Connect to backend to extract actual PDF content.\n\nThe uploaded PDF will be processed by the AI agent to generate a BPMN diagram.`
      } finally {
        this.isUploading = false
      }
    },

    async handleDesign() {
      // if (!this.extractedText) return

      this.isDesigning = true
      this.designError = ''
      this.bpmnXml = this.getSampleBpmnXml()

      try {
        const bpmnXml = await generateBpmn(this.extractedText)
        this.bpmnXml = bpmnXml
      } catch (err: any) {
        this.designError = err.message || 'Failed to design BPMN'
        // For demo purposes, set a sample BPMN XML
        this.bpmnXml = this.getSampleBpmnXml()
      } finally {
        this.isDesigning = false
      }
    },

    handleBpmnError(error: Error) {
      console.error('BPMN Modeler error:', error)
    },

    handleBpmnLoaded() {
      console.log('BPMN diagram loaded successfully')
    },

    clearAll() {
      this.pdfFile = null
      if (this.pdfUrl) {
        URL.revokeObjectURL(this.pdfUrl)
        this.pdfUrl = ''
      }
      this.extractedText = ''
      this.bpmnXml = ''
      this.uploadError = ''
      this.designError = ''
    },

    getSampleBpmnXml(): string {
      return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="Definitions_1"
                  targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_1" isExecutable="true">
    <bpmn:startEvent id="StartEvent_1" name="Start">
      <bpmn:outgoing>Flow_1</bpmn:outgoing>
    </bpmn:startEvent>
    <bpmn:task id="Task_1" name="Review Document">
      <bpmn:incoming>Flow_1</bpmn:incoming>
      <bpmn:outgoing>Flow_2</bpmn:outgoing>
    </bpmn:task>
    <bpmn:task id="Task_2" name="Process Request">
      <bpmn:incoming>Flow_2</bpmn:incoming>
      <bpmn:outgoing>Flow_3</bpmn:outgoing>
    </bpmn:task>
    <bpmn:endEvent id="EndEvent_1" name="End">
      <bpmn:incoming>Flow_3</bpmn:incoming>
    </bpmn:endEvent>
    <bpmn:sequenceFlow id="Flow_1" sourceRef="StartEvent_1" targetRef="Task_1" />
    <bpmn:sequenceFlow id="Flow_2" sourceRef="Task_1" targetRef="Task_2" />
    <bpmn:sequenceFlow id="Flow_3" sourceRef="Task_2" targetRef="EndEvent_1" />
  </bpmn:process>
  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">
      <bpmndi:BPMNShape id="StartEvent_1_di" bpmnElement="StartEvent_1">
        <dc:Bounds x="152" y="102" width="36" height="36" />
        <bpmndi:BPMNLabel>
          <dc:Bounds x="158" y="145" width="24" height="14" />
        </bpmndi:BPMNLabel>
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_1_di" bpmnElement="Task_1">
        <dc:Bounds x="240" y="80" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Task_2_di" bpmnElement="Task_2">
        <dc:Bounds x="390" y="80" width="100" height="80" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="EndEvent_1_di" bpmnElement="EndEvent_1">
        <dc:Bounds x="542" y="102" width="36" height="36" />
        <bpmndi:BPMNLabel>
          <dc:Bounds x="550" y="145" width="20" height="14" />
        </bpmndi:BPMNLabel>
      </bpmndi:BPMNShape>
      <bpmndi:BPMNEdge id="Flow_1_di" bpmnElement="Flow_1">
        <di:waypoint x="188" y="120" />
        <di:waypoint x="240" y="120" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_2_di" bpmnElement="Flow_2">
        <di:waypoint x="340" y="120" />
        <di:waypoint x="390" y="120" />
      </bpmndi:BPMNEdge>
      <bpmndi:BPMNEdge id="Flow_3_di" bpmnElement="Flow_3">
        <di:waypoint x="490" y="120" />
        <di:waypoint x="542" y="120" />
      </bpmndi:BPMNEdge>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`
    }
  },

  beforeUnmount() {
    if (this.pdfUrl) {
      URL.revokeObjectURL(this.pdfUrl)
    }
  }
})
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <!-- Header -->
    <header class="bg-white dark:bg-gray-800 shadow-sm">
      <div class="mx-auto px-4 py-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between">
          <h1 class="text-2xl font-bold text-gray-900 dark:text-white">
            BPMN AI Agent
          </h1>
          <div class="flex items-center gap-4">
            <UButton
              icon="i-lucide-wand-2"
              size="lg"
              :loading="isDesigning"
              :disabled="!canDesign"
              @click="handleDesign"
            >
              Design BPMN
            </UButton>
            <UButton
              v-if="pdfFile"
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              @click="clearAll"
            >
              Clear All
            </UButton>
          </div>
        </div>
      </div>
    </header>

    <!-- Main Content -->
    <main class="mx-auto px-4 py-6 sm:px-6 lg:px-8">
      <!-- Top Row: 3 Columns -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <!-- Column 1: PDF Upload -->
        <UCard class="h-full">
          <template #header>
            <h2 class="text-lg font-semibold">Upload PDF</h2>
          </template>

          <UFileUpload
            accept="application/pdf"
            label="Drop your PDF here"
            description="PDF files only (max. 10MB)"
            icon="i-lucide-file-text"
            class="min-h-[200px]"
            @update:model-value="handleFileChange"
          />

          <div v-if="uploadError" class="mt-4">
            <p class="text-sm text-red-500">{{ uploadError }}</p>
          </div>
        </UCard>

        <!-- Column 2: PDF Preview -->
        <UCard class="h-full">
          <template #header>
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-semibold">PDF Preview</h2>
              <span v-if="pdfFile" class="text-xs text-gray-500 truncate max-w-[150px]">{{ pdfFile?.name }}</span>
            </div>
          </template>

          <div v-if="pdfUrl" class="relative">
            <iframe
              :src="pdfUrl"
              class="w-full h-[300px] border border-gray-200 dark:border-gray-700 rounded"
              title="PDF Preview"
            />
          </div>
          <div v-else class="flex items-center justify-center h-[300px] text-gray-400">
            <div class="text-center">
              <p class="text-sm">No PDF uploaded</p>
            </div>
          </div>
        </UCard>

        <!-- Column 3: Extracted Text -->
        <UCard class="h-full">
          <template #header>
            <div class="flex items-center justify-between">
              <h2 class="text-lg font-semibold">Process Description</h2>
              <UButton
                v-if="extractedText"
                icon="i-lucide-copy"
                size="xs"
                color="neutral"
                variant="ghost"
                @click="navigator.clipboard.writeText(extractedText)"
              />
            </div>
          </template>

          <div v-if="isUploading" class="flex items-center justify-center h-[300px]">
            <UButton loading variant="ghost">
              Analyzing PDF...
            </UButton>
          </div>

          <div v-else-if="extractedText" class="relative">
            <textarea
              v-model="extractedText"
              class="w-full h-[300px] p-3 text-sm font-mono bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded resize-none focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Process description will appear here..."
            />
          </div>

          <div v-else class="flex items-center justify-center h-[300px] text-gray-400">
            <div class="text-center">
              <p class="text-sm">Upload a PDF to extract process description</p>
            </div>
          </div>
        </UCard>
      </div>

      <!-- Bottom: Full Width BPMN Modeler -->
      <div class="w-full">
        <BpmnModeler
          v-model:xml="bpmnXml"
          @error="handleBpmnError"
          @loaded="handleBpmnLoaded"
        />

        <div v-if="designError" class="mt-4">
          <UCard variant="soft">
            <div class="flex items-center gap-2 text-red-500">
              <span class="text-sm">{{ designError }}</span>
            </div>
          </UCard>
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* Custom styles for the page */
</style>