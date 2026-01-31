// API Service for BPMN Agent

import { useSettings } from '../stores/settings'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

// Timeout configuration (5 minutes for AI operations)
const DEFAULT_TIMEOUT = 30 * 1000 // 30 seconds for simple requests
const AI_TIMEOUT = 5 * 60 * 1000 // 5 minutes for AI operations

/**
 * Get AI settings headers for API requests
 */
function getAIHeaders(): Record<string, string> {
  const { getHeaders } = useSettings()
  return getHeaders()
}

// Explainable AI response structure
export interface ExplainableResponse {
  decision: string
  explanation: string
}

export interface PdfAnalyzeResponse {
  filename: string
  decision: string
  explanation: string
}

export interface BpmnGenerateResponse {
  decision: string
  explanation: string
  bpmnXml: string
}

export interface PipelineStepResponse {
  agent: string
  decision: string
  explanation: string
}

export interface PipelineResponse {
  filename: string
  steps: PipelineStepResponse[]
  bpmnXml: string
}

export interface ApiError {
  error: string
  details?: string
}

export interface HealthResponse {
  status: string
  timestamp: string
}

// ═══════════════════════════════════════════════════════════════
// Agent 3: Process Optimization Types
// ═══════════════════════════════════════════════════════════════

export interface ActivityDuration {
  min: number
  max: number
  unit: string
}

export interface ProcessActivity {
  id: string
  name: string
  type: 'task' | 'decision' | 'parallel' | 'approval'
  performer: string
  duration: ActivityDuration
  cost: number
  resources: number
  probability: number
}

export interface ProcessFlow {
  from: string
  to: string
  condition: string | null
  probability: number
}

export interface ProcessResource {
  role: string
  capacity: number
  costPerHour: number
}

export interface ProcessStructure {
  processName: string
  activities: ProcessActivity[]
  flows: ProcessFlow[]
  resources: ProcessResource[]
}

export interface Scenario {
  name: string
  description?: string
  modifications?: {
    activities?: Array<{
      id: string
      duration?: ActivityDuration
      cost?: number
      resources?: number
    }>
    resources?: ProcessResource[]
  }
}

export interface ThroughputMetrics {
  avg: number
  min: number
  max: number
  median: number
}

export interface CostMetrics {
  avg: number
  total: number
}

export interface PerformanceMetrics {
  throughput: ThroughputMetrics
  cost: CostMetrics
  waitingTime: Record<string, number>
  utilization: Record<string, number>
  casesCompleted: number
}

export interface SimulationResult {
  scenario: string
  metrics: PerformanceMetrics
  events: Array<unknown>
}

export interface Bottleneck {
  activityId: string
  activityName: string
  severity: 'high' | 'medium' | 'low'
  reason: string
  impact: string
  metrics: {
    utilization: number
    waitingTime: number
    frequency: number
  }
}

export interface AntiPattern {
  pattern: string
  location: string
  description: string
}

export interface BottleneckAnalysis {
  bottlenecks: Bottleneck[]
  antiPatterns: AntiPattern[]
}

export interface ExpectedImpact {
  throughputReduction: string
  costChange: string
  riskLevel: 'low' | 'medium' | 'high'
}

export interface Recommendation {
  id: string
  title: string
  type: 'parallelize' | 'aggregate' | 'remove' | 'automate' | 'reallocate'
  description: string
  affectedActivities: string[]
  expectedImpact: ExpectedImpact
  implementation: string
}

export interface ToBeModel {
  activities: ProcessActivity[]
  flows: ProcessFlow[]
  changes: string
}

export interface Improvements {
  recommendations: Recommendation[]
  toBeModel: ToBeModel
  tradeoffAnalysis: {
    costVsTime: string
    costVsRisk: string
    timeVsRisk: string
  }
}

export interface TradeoffAnalysis {
  paretoFrontier: string[]
  recommendations: {
    costOptimal: string
    timeOptimal: string
    balanced: string
  }
  analysis: string
}

export interface OptimizationResults {
  processStructure: ProcessStructure
  scenarios: Scenario[]
  simulationResults: SimulationResult[]
  bottleneckAnalysis: BottleneckAnalysis
  improvements: Improvements
  tradeoffAnalysis: TradeoffAnalysis
}

// Agent 3 API Response types
export interface Agent3AnalyzeResponse {
  decision: string
  explanation: string
  processStructure: ProcessStructure
}

export interface Agent3ScenariosResponse {
  decision: string
  explanation: string
  scenarios: Scenario[]
}

export interface Agent3SimulateResponse {
  decision: string
  explanation: string
  simulationResults: SimulationResult[]
}

export interface Agent3OptimizeResponse {
  decision: string
  explanation: string
  bottleneckAnalysis: BottleneckAnalysis
  improvements: Improvements
  tradeoffAnalysis: TradeoffAnalysis
}

export interface Agent3FullAnalysisResponse {
  decision: string
  explanation: string
  results: OptimizationResults
  report: string
}

/**
 * Fetch with timeout support
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeout: number = DEFAULT_TIMEOUT
): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    })
    return response
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Request timed out after ${timeout / 1000} seconds`)
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Health check
 */
export async function healthCheck(): Promise<HealthResponse> {
  const response = await fetchWithTimeout(`${API_BASE_URL}/health`)

  if (!response.ok) {
    throw new Error(`Health check failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Upload PDF to backend and get extracted process logic
 * POST /api/agent2/analyze-pdf
 */
export async function analyzePdf(file: File): Promise<PdfAnalyzeResponse> {
  const formData = new FormData()
  formData.append('pdf', file)

  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent2/analyze-pdf`,
    {
      method: 'POST',
      headers: getAIHeaders(),
      body: formData
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Upload failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Generate BPMN XML from process description
 * POST /api/agent1/generate-bpmn
 * Returns: { decision, explanation, bpmnXml }
 */
export async function generateBpmn(processDescription: string): Promise<BpmnGenerateResponse> {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent1/generate-bpmn`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAIHeaders()
      },
      body: JSON.stringify({ processDescription })
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `BPMN generation failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Full pipeline: Upload PDF and get BPMN XML with explanations
 * POST /api/pipeline/pdf-to-bpmn
 * Returns: { filename, steps: [{ agent, decision, explanation }], bpmnXml }
 */
export async function pdfToBpmn(file: File): Promise<PipelineResponse> {
  const formData = new FormData()
  formData.append('pdf', file)

  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/pipeline/pdf-to-bpmn`,
    {
      method: 'POST',
      headers: getAIHeaders(),
      body: formData
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Pipeline failed: ${response.statusText}`)
  }

  return response.json()
}

// ═══════════════════════════════════════════════════════════════
// Agent 3: Process Optimization API Functions
// ═══════════════════════════════════════════════════════════════

/**
 * Analyze process structure from description
 * POST /api/agent3/analyze
 */
export async function analyzeProcessStructure(
  processDescription: string,
  bpmnXml?: string
): Promise<Agent3AnalyzeResponse> {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent3/analyze`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAIHeaders()
      },
      body: JSON.stringify({ processDescription, bpmnXml })
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Analysis failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Generate what-if scenarios for a process structure
 * POST /api/agent3/scenarios
 */
export async function generateScenarios(
  processStructure: ProcessStructure
): Promise<Agent3ScenariosResponse> {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent3/scenarios`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAIHeaders()
      },
      body: JSON.stringify({ processStructure })
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Scenario generation failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Run process simulation
 * POST /api/agent3/simulate
 */
export async function runSimulation(
  processStructure: ProcessStructure,
  scenarios: Scenario[],
  numInstances: number = 100
): Promise<Agent3SimulateResponse> {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent3/simulate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAIHeaders()
      },
      body: JSON.stringify({ processStructure, scenarios, numInstances })
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Simulation failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Optimize process (bottleneck detection + recommendations)
 * POST /api/agent3/optimize
 */
export async function optimizeProcess(
  processStructure: ProcessStructure,
  simulationResults: SimulationResult[]
): Promise<Agent3OptimizeResponse> {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent3/optimize`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAIHeaders()
      },
      body: JSON.stringify({ processStructure, simulationResults })
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Optimization failed: ${response.statusText}`)
  }

  return response.json()
}

/**
 * Full analysis pipeline - combines all steps
 * POST /api/agent3/full-analysis
 */
export async function fullProcessAnalysis(
  processDescription: string,
  bpmnXml?: string,
  numInstances: number = 50
): Promise<Agent3FullAnalysisResponse> {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent3/full-analysis`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAIHeaders()
      },
      body: JSON.stringify({ processDescription, bpmnXml, numInstances })
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Full analysis failed: ${response.statusText}`)
  }

  return response.json()
}

export default {
  healthCheck,
  analyzePdf,
  generateBpmn,
  pdfToBpmn,
  // Agent 3 functions
  analyzeProcessStructure,
  generateScenarios,
  runSimulation,
  optimizeProcess,
  fullProcessAnalysis
}

// Re-export types for convenience
export type {
  ExplainableResponse,
  PdfAnalyzeResponse,
  BpmnGenerateResponse,
  PipelineStepResponse,
  PipelineResponse,
  ApiError,
  HealthResponse,
  // Agent 3 types
  ProcessStructure,
  ProcessActivity,
  ProcessFlow,
  ProcessResource,
  Scenario,
  SimulationResult,
  PerformanceMetrics,
  Bottleneck,
  BottleneckAnalysis,
  Recommendation,
  Improvements,
  TradeoffAnalysis,
  OptimizationResults,
  Agent3AnalyzeResponse,
  Agent3ScenariosResponse,
  Agent3SimulateResponse,
  Agent3OptimizeResponse,
  Agent3FullAnalysisResponse
}