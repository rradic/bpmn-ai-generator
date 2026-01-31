<script lang="ts">
import { defineComponent } from 'vue'
import BpmnViewer from '@/components/BpmnViewer.vue'
import {
  fullProcessAnalysis,
  analyzeProcessStructure,
  generateScenarios,
  runSimulation,
  optimizeProcess
} from '@/services/api'
import type {
  Agent3FullAnalysisResponse,
  ProcessStructure,
  Scenario,
  SimulationResult,
  BottleneckAnalysis,
  Improvements,
  TradeoffAnalysis,
  Bottleneck,
  Recommendation
} from '@/services/api'

type AnalysisStep = 'idle' | 'analyzing' | 'scenarios' | 'simulating' | 'optimizing' | 'complete'

export default defineComponent({
  name: 'OptimizationPage',

  components: {
    BpmnViewer
  },

  data() {
    return {
      // Input
      processDescription: '',
      bpmnXml: '',
      numInstances: 50,

      // Analysis state
      currentStep: 'idle' as AnalysisStep,
      isLoading: false,
      error: '',

      // Results
      fullAnalysisResult: null as Agent3FullAnalysisResponse | null,
      processStructure: null as ProcessStructure | null,
      scenarios: [] as Scenario[],
      simulationResults: [] as SimulationResult[],
      bottleneckAnalysis: null as BottleneckAnalysis | null,
      improvements: null as Improvements | null,
      tradeoffAnalysis: null as TradeoffAnalysis | null,
      report: '',

      // UI state
      activeTab: 'analysis',
      showReport: false
    }
  },

  computed: {
    canAnalyze(): boolean {
      return !!this.processDescription.trim() && !this.isLoading
    },
    stepProgress(): number {
      const steps: AnalysisStep[] = ['idle', 'analyzing', 'scenarios', 'simulating', 'optimizing', 'complete']
      return steps.indexOf(this.currentStep)
    },
    hasResults(): boolean {
      return !!this.processStructure || !!this.fullAnalysisResult
    }
  },

  methods: {
    async runFullAnalysis() {
      if (!this.canAnalyze) return

      this.isLoading = true
      this.error = ''
      this.currentStep = 'analyzing'
      this.resetResults()

      try {
        const result = await fullProcessAnalysis(
          this.processDescription,
          this.bpmnXml || undefined,
          this.numInstances
        )

        this.fullAnalysisResult = result
        this.processStructure = result.results.processStructure
        this.scenarios = result.results.scenarios
        this.simulationResults = result.results.simulationResults
        this.bottleneckAnalysis = result.results.bottleneckAnalysis
        this.improvements = result.results.improvements
        this.tradeoffAnalysis = result.results.tradeoffAnalysis
        this.report = result.report

        this.currentStep = 'complete'
        this.activeTab = 'analysis'
      } catch (err: any) {
        this.error = err.message || 'Failed to complete analysis'
        this.currentStep = 'idle'
      } finally {
        this.isLoading = false
      }
    },

    async runStepByStep() {
      if (!this.canAnalyze) return

      this.isLoading = true
      this.error = ''
      this.resetResults()

      try {
        // Step 1: Analyze process structure
        this.currentStep = 'analyzing'
        const analyzeResult = await analyzeProcessStructure(
          this.processDescription,
          this.bpmnXml || undefined
        )
        this.processStructure = analyzeResult.processStructure

        // Step 2: Generate scenarios
        this.currentStep = 'scenarios'
        const scenariosResult = await generateScenarios(this.processStructure)
        this.scenarios = scenariosResult.scenarios

        // Step 3: Run simulation
        this.currentStep = 'simulating'
        const simulateResult = await runSimulation(
          this.processStructure,
          this.scenarios,
          this.numInstances
        )
        this.simulationResults = simulateResult.simulationResults

        // Step 4: Optimize
        this.currentStep = 'optimizing'
        const optimizeResult = await optimizeProcess(
          this.processStructure,
          this.simulationResults
        )
        this.bottleneckAnalysis = optimizeResult.bottleneckAnalysis
        this.improvements = optimizeResult.improvements
        this.tradeoffAnalysis = optimizeResult.tradeoffAnalysis

        this.currentStep = 'complete'
        this.activeTab = 'analysis'
      } catch (err: any) {
        this.error = err.message || 'Failed to complete analysis'
      } finally {
        this.isLoading = false
      }
    },

    resetResults() {
      this.fullAnalysisResult = null
      this.processStructure = null
      this.scenarios = []
      this.simulationResults = []
      this.bottleneckAnalysis = null
      this.improvements = null
      this.tradeoffAnalysis = null
      this.report = ''
    },

    clearAll() {
      this.processDescription = ''
      this.bpmnXml = ''
      this.error = ''
      this.currentStep = 'idle'
      this.resetResults()
    },

    getSeverityColor(severity: string): string {
      const colors: Record<string, string> = {
        high: 'error',
        medium: 'warning',
        low: 'success'
      }
      return colors[severity] || 'neutral'
    },

    getTypeIcon(type: string): string {
      const icons: Record<string, string> = {
        parallelize: 'i-lucide-git-branch',
        aggregate: 'i-lucide-layers',
        remove: 'i-lucide-trash-2',
        automate: 'i-lucide-bot',
        reallocate: 'i-lucide-users'
      }
      return icons[type] || 'i-lucide-lightbulb'
    },

    formatNumber(num: number, decimals: number = 2): string {
      return num?.toFixed(decimals) || '0'
    },

    downloadReport() {
      if (!this.report) return
      const blob = new Blob([this.report], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'process_optimization_report.txt'
      a.click()
      URL.revokeObjectURL(url)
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
          <div class="flex items-center gap-3">
            <UButton
              icon="i-lucide-play"
              size="lg"
              :loading="isLoading"
              :disabled="!canAnalyze"
              @click="runFullAnalysis"
            >
              Run Full Analysis
            </UButton>
            <UButton
              v-if="hasResults"
              icon="i-lucide-download"
              color="neutral"
              variant="outline"
              @click="downloadReport"
              :disabled="!report"
            >
              Download Report
            </UButton>
            <UButton
              v-if="processDescription"
              icon="i-lucide-trash-2"
              color="error"
              variant="ghost"
              @click="clearAll"
            >
              Clear
            </UButton>
          </div>
        </div>
      </div>
    </header>

    <!-- Progress Bar -->
    <div v-if="isLoading" class="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
      <div class="flex items-center gap-4">
        <div class="flex-1">
          <div class="flex justify-between mb-1">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
              {{ currentStep === 'analyzing' ? 'Analyzing process structure...' :
                 currentStep === 'scenarios' ? 'Generating scenarios...' :
                 currentStep === 'simulating' ? 'Running simulations...' :
                 currentStep === 'optimizing' ? 'Optimizing process...' :
                 'Processing...' }}
            </span>
            <span class="text-sm text-gray-500">Step {{ stepProgress }} of 5</span>
          </div>
          <UProgress :value="stepProgress * 20" color="primary" />
        </div>
      </div>
    </div>

    <!-- Main Content -->
    <main class="mx-auto px-4 py-6 sm:px-6 lg:px-8">
      <!-- Input Section -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <!-- Process Description -->
        <UCard>
          <template #header>
            <h2 class="text-lg font-semibold flex items-center gap-2">
              <span class="i-lucide-file-text text-primary"></span>
              Process Description
            </h2>
          </template>

          <textarea
            v-model="processDescription"
            class="w-full h-[200px] p-3 text-sm font-mono bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Enter your process description here...

Example:
1. Customer submits order
2. System validates order details
3. If valid, process payment
4. Send confirmation email
5. Ship product

Resources:
- Customer Service: 5 agents ($25/hr)
- Warehouse: 3 workers ($20/hr)"
          />

          <div class="mt-3 flex items-center gap-4">
            <label class="text-sm text-gray-600 dark:text-gray-400">
              Simulation instances:
            </label>
            <UInput
              v-model.number="numInstances"
              type="number"
              :min="10"
              :max="500"
              size="sm"
              class="w-24"
            />
          </div>
        </UCard>

        <!-- BPMN XML (Optional) -->
        <UCard>
          <template #header>
            <h2 class="text-lg font-semibold flex items-center gap-2">
              <span class="i-lucide-code text-primary"></span>
              BPMN XML (Optional)
            </h2>
          </template>

          <textarea
            v-model="bpmnXml"
            class="w-full h-[200px] p-3 text-sm font-mono bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Paste your BPMN XML here for more accurate analysis (optional)..."
          />
        </UCard>
      </div>

      <!-- Error Display -->
      <div v-if="error" class="mb-6">
        <UAlert color="error" icon="i-lucide-alert-circle">
          <template #title>Error</template>
          <template #description>{{ error }}</template>
        </UAlert>
      </div>

      <!-- Results Section -->
      <div v-if="hasResults" class="space-y-6">
        <!-- Tabs -->
        <UTabs
          v-model="activeTab"
          :items="[
            { label: 'Analysis', value: 'analysis', icon: 'i-lucide-search' },
            { label: 'Scenarios', value: 'scenarios', icon: 'i-lucide-git-branch' },
            { label: 'Simulation', value: 'simulation', icon: 'i-lucide-activity' },
            { label: 'Bottlenecks', value: 'bottlenecks', icon: 'i-lucide-alert-triangle' },
            { label: 'Recommendations', value: 'recommendations', icon: 'i-lucide-lightbulb' },
            { label: 'Report', value: 'report', icon: 'i-lucide-file-text' }
          ]"
        />

        <!-- Analysis Tab -->
        <div v-if="activeTab === 'analysis' && processStructure">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Process Info -->
            <UCard>
              <template #header>
                <h3 class="font-semibold">Process Overview</h3>
              </template>
              <div class="space-y-3">
                <div>
                  <span class="text-sm text-gray-500">Process Name</span>
                  <p class="font-medium">{{ processStructure.processName }}</p>
                </div>
                <div>
                  <span class="text-sm text-gray-500">Activities</span>
                  <p class="font-medium">{{ processStructure.activities.length }}</p>
                </div>
                <div>
                  <span class="text-sm text-gray-500">Flows</span>
                  <p class="font-medium">{{ processStructure.flows.length }}</p>
                </div>
                <div>
                  <span class="text-sm text-gray-500">Resource Types</span>
                  <p class="font-medium">{{ processStructure.resources.length }}</p>
                </div>
              </div>
            </UCard>

            <!-- Activities -->
            <UCard class="lg:col-span-2">
              <template #header>
                <h3 class="font-semibold">Activities</h3>
              </template>
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b dark:border-gray-700">
                      <th class="text-left py-2 px-2">ID</th>
                      <th class="text-left py-2 px-2">Name</th>
                      <th class="text-left py-2 px-2">Type</th>
                      <th class="text-left py-2 px-2">Performer</th>
                      <th class="text-right py-2 px-2">Duration</th>
                      <th class="text-right py-2 px-2">Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="activity in processStructure.activities"
                      :key="activity.id"
                      class="border-b dark:border-gray-700"
                    >
                      <td class="py-2 px-2 font-mono text-xs">{{ activity.id }}</td>
                      <td class="py-2 px-2">{{ activity.name }}</td>
                      <td class="py-2 px-2">
                        <UBadge size="xs" color="neutral" variant="subtle">{{ activity.type }}</UBadge>
                      </td>
                      <td class="py-2 px-2">{{ activity.performer }}</td>
                      <td class="py-2 px-2 text-right">{{ activity.duration.min }}-{{ activity.duration.max }} {{ activity.duration.unit }}</td>
                      <td class="py-2 px-2 text-right">${{ activity.cost }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </UCard>
          </div>

          <!-- Resources -->
          <UCard class="mt-6">
            <template #header>
              <h3 class="font-semibold">Resources</h3>
            </template>
            <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              <div
                v-for="resource in processStructure.resources"
                :key="resource.role"
                class="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                <div class="flex items-center gap-2 mb-2">
                  <span class="i-lucide-user text-primary"></span>
                  <span class="font-medium">{{ resource.role }}</span>
                </div>
                <div class="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <div>Capacity: {{ resource.capacity }}</div>
                  <div>Cost: ${{ resource.costPerHour }}/hr</div>
                </div>
              </div>
            </div>
          </UCard>
        </div>

        <!-- Scenarios Tab -->
        <div v-if="activeTab === 'scenarios' && scenarios.length">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <UCard v-for="(scenario, index) in scenarios" :key="index">
              <template #header>
                <h3 class="font-semibold flex items-center gap-2">
                  <span class="i-lucide-flask text-primary"></span>
                  {{ scenario.name }}
                </h3>
              </template>
              <p v-if="scenario.description" class="text-sm text-gray-600 dark:text-gray-400">
                {{ scenario.description }}
              </p>
              <div v-if="scenario.modifications" class="mt-3 text-xs">
                <span class="text-gray-500">Modified activities: </span>
                <span>{{ scenario.modifications.activities?.length || 0 }}</span>
              </div>
            </UCard>
          </div>
        </div>

        <!-- Simulation Tab -->
        <div v-if="activeTab === 'simulation' && simulationResults.length">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <UCard v-for="result in simulationResults" :key="result.scenario">
              <template #header>
                <h3 class="font-semibold">{{ result.scenario }}</h3>
              </template>
              <div class="grid grid-cols-2 gap-4">
                <div class="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div class="text-xs text-blue-600 dark:text-blue-400 uppercase">Avg Throughput</div>
                  <div class="text-xl font-bold text-blue-700 dark:text-blue-300">
                    {{ formatNumber(result.metrics.throughput.avg) }} hrs
                  </div>
                </div>
                <div class="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <div class="text-xs text-green-600 dark:text-green-400 uppercase">Avg Cost</div>
                  <div class="text-xl font-bold text-green-700 dark:text-green-300">
                    ${{ formatNumber(result.metrics.cost.avg) }}
                  </div>
                </div>
                <div class="p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <div class="text-xs text-purple-600 dark:text-purple-400 uppercase">Cases Completed</div>
                  <div class="text-xl font-bold text-purple-700 dark:text-purple-300">
                    {{ result.metrics.casesCompleted }}
                  </div>
                </div>
                <div class="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                  <div class="text-xs text-orange-600 dark:text-orange-400 uppercase">Min/Max Time</div>
                  <div class="text-lg font-bold text-orange-700 dark:text-orange-300">
                    {{ formatNumber(result.metrics.throughput.min) }} - {{ formatNumber(result.metrics.throughput.max) }}
                  </div>
                </div>
              </div>

              <!-- Resource Utilization -->
              <div v-if="Object.keys(result.metrics.utilization).length" class="mt-4">
                <h4 class="text-sm font-medium mb-2">Resource Utilization</h4>
                <div class="space-y-2">
                  <div v-for="(util, role) in result.metrics.utilization" :key="role" class="flex items-center gap-2">
                    <span class="text-xs w-24 truncate">{{ role }}</span>
                    <UProgress :value="Math.min(util, 100)" size="sm" class="flex-1" />
                    <span class="text-xs w-12 text-right">{{ formatNumber(util, 1) }}%</span>
                  </div>
                </div>
              </div>
            </UCard>
          </div>
        </div>

        <!-- Bottlenecks Tab -->
        <div v-if="activeTab === 'bottlenecks' && bottleneckAnalysis">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Bottlenecks -->
            <UCard>
              <template #header>
                <h3 class="font-semibold flex items-center gap-2">
                  <span class="i-lucide-alert-triangle text-warning"></span>
                  Bottlenecks ({{ bottleneckAnalysis.bottlenecks.length }})
                </h3>
              </template>
              <div class="space-y-4">
                <div
                  v-for="(bottleneck, index) in bottleneckAnalysis.bottlenecks"
                  :key="index"
                  class="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <div class="flex items-start justify-between mb-2">
                    <span class="font-medium">{{ bottleneck.activityName }}</span>
                    <UBadge :color="getSeverityColor(bottleneck.severity)" size="xs">
                      {{ bottleneck.severity.toUpperCase() }}
                    </UBadge>
                  </div>
                  <p class="text-sm text-gray-600 dark:text-gray-400 mb-2">{{ bottleneck.reason }}</p>
                  <p class="text-xs text-gray-500">Impact: {{ bottleneck.impact }}</p>
                </div>
                <div v-if="!bottleneckAnalysis.bottlenecks.length" class="text-center text-gray-500 py-4">
                  No bottlenecks detected
                </div>
              </div>
            </UCard>

            <!-- Anti-Patterns -->
            <UCard>
              <template #header>
                <h3 class="font-semibold flex items-center gap-2">
                  <span class="i-lucide-bug text-error"></span>
                  Anti-Patterns ({{ bottleneckAnalysis.antiPatterns.length }})
                </h3>
              </template>
              <div class="space-y-4">
                <div
                  v-for="(pattern, index) in bottleneckAnalysis.antiPatterns"
                  :key="index"
                  class="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <div class="font-medium mb-1">{{ pattern.pattern.replace(/_/g, ' ') }}</div>
                  <p class="text-sm text-gray-600 dark:text-gray-400 mb-1">{{ pattern.description }}</p>
                  <p class="text-xs text-gray-500">Location: {{ pattern.location }}</p>
                </div>
                <div v-if="!bottleneckAnalysis.antiPatterns.length" class="text-center text-gray-500 py-4">
                  No anti-patterns detected
                </div>
              </div>
            </UCard>
          </div>
        </div>

        <!-- Recommendations Tab -->
        <div v-if="activeTab === 'recommendations' && improvements">
          <div class="grid grid-cols-1 gap-6">
            <!-- Recommendations List -->
            <UCard>
              <template #header>
                <h3 class="font-semibold flex items-center gap-2">
                  <span class="i-lucide-lightbulb text-warning"></span>
                  Optimization Recommendations ({{ improvements.recommendations.length }})
                </h3>
              </template>
              <div class="space-y-4">
                <div
                  v-for="(rec, index) in improvements.recommendations"
                  :key="rec.id"
                  class="p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <div class="flex items-start gap-3">
                    <div class="p-2 bg-primary/10 rounded-lg">
                      <span :class="getTypeIcon(rec.type)" class="text-xl text-primary"></span>
                    </div>
                    <div class="flex-1">
                      <div class="flex items-center gap-2 mb-1">
                        <span class="font-medium">{{ index + 1 }}. {{ rec.title }}</span>
                        <UBadge size="xs" color="neutral" variant="subtle">{{ rec.type }}</UBadge>
                      </div>
                      <p class="text-sm text-gray-600 dark:text-gray-400 mb-3">{{ rec.description }}</p>

                      <div class="grid grid-cols-3 gap-3 mb-3">
                        <div class="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                          <div class="text-xs text-gray-500">Time Impact</div>
                          <div class="font-medium text-green-600">{{ rec.expectedImpact.throughputReduction }}</div>
                        </div>
                        <div class="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                          <div class="text-xs text-gray-500">Cost Impact</div>
                          <div class="font-medium text-blue-600">{{ rec.expectedImpact.costChange }}</div>
                        </div>
                        <div class="text-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                          <div class="text-xs text-gray-500">Risk Level</div>
                          <div :class="{
                            'text-green-600': rec.expectedImpact.riskLevel === 'low',
                            'text-yellow-600': rec.expectedImpact.riskLevel === 'medium',
                            'text-red-600': rec.expectedImpact.riskLevel === 'high'
                          }" class="font-medium">{{ rec.expectedImpact.riskLevel }}</div>
                        </div>
                      </div>

                      <div class="text-xs text-gray-500">
                        <strong>Implementation:</strong> {{ rec.implementation }}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </UCard>

            <!-- Trade-off Analysis -->
            <UCard v-if="tradeoffAnalysis">
              <template #header>
                <h3 class="font-semibold flex items-center gap-2">
                  <span class="i-lucide-scale text-primary"></span>
                  Trade-off Analysis
                </h3>
              </template>
              <div class="space-y-4">
                <p class="text-gray-600 dark:text-gray-400">{{ tradeoffAnalysis.analysis }}</p>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div class="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg text-center">
                    <div class="text-sm text-green-600 dark:text-green-400 mb-1">Cost Optimal</div>
                    <div class="font-medium text-green-700 dark:text-green-300">
                      {{ tradeoffAnalysis.recommendations.costOptimal }}
                    </div>
                  </div>
                  <div class="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
                    <div class="text-sm text-blue-600 dark:text-blue-400 mb-1">Time Optimal</div>
                    <div class="font-medium text-blue-700 dark:text-blue-300">
                      {{ tradeoffAnalysis.recommendations.timeOptimal }}
                    </div>
                  </div>
                  <div class="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg text-center">
                    <div class="text-sm text-purple-600 dark:text-purple-400 mb-1">Balanced</div>
                    <div class="font-medium text-purple-700 dark:text-purple-300">
                      {{ tradeoffAnalysis.recommendations.balanced }}
                    </div>
                  </div>
                </div>

                <div v-if="tradeoffAnalysis.paretoFrontier.length" class="mt-4">
                  <h4 class="text-sm font-medium mb-2">Pareto Frontier Scenarios</h4>
                  <div class="flex flex-wrap gap-2">
                    <UBadge v-for="scenario in tradeoffAnalysis.paretoFrontier" :key="scenario" color="primary" variant="subtle">
                      {{ scenario }}
                    </UBadge>
                  </div>
                </div>
              </div>
            </UCard>
          </div>
        </div>

        <!-- Report Tab -->
        <div v-if="activeTab === 'report'">
          <UCard>
            <template #header>
              <div class="flex items-center justify-between">
                <h3 class="font-semibold flex items-center gap-2">
                  <span class="i-lucide-file-text text-primary"></span>
                  Full Report
                </h3>
                <UButton
                  icon="i-lucide-download"
                  size="sm"
                  color="neutral"
                  variant="outline"
                  @click="downloadReport"
                  :disabled="!report"
                >
                  Download
                </UButton>
              </div>
            </template>
            <pre v-if="report" class="whitespace-pre-wrap text-sm font-mono bg-gray-50 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto">{{ report }}</pre>
            <div v-else class="text-center text-gray-500 py-8">
              <p>No report available. Run full analysis to generate a report.</p>
            </div>
          </UCard>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="!hasResults && !isLoading" class="text-center py-12">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
          <span class="i-lucide-bar-chart-3 text-3xl text-gray-400"></span>
        </div>
        <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No Analysis Yet
        </h3>
        <p class="text-gray-500 max-w-md mx-auto mb-6">
          Enter a process description and click "Run Full Analysis" to analyze and optimize your business process.
        </p>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* Custom styles for the optimization page */
</style>