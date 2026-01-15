// API Service for BPMN Agent

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'

// Timeout configuration (5 minutes for AI operations)
const DEFAULT_TIMEOUT = 30 * 1000 // 30 seconds for simple requests
const AI_TIMEOUT = 5 * 60 * 1000 // 5 minutes for AI operations

export interface PdfAnalyzeResponse {
  filename: string
  processLogic: string
}

export interface ApiError {
  error: string
  details?: string
}

export interface HealthResponse {
  status: string
  timestamp: string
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
 */
export async function generateBpmn(processDescription: string): Promise<string> {
  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/agent1/generate-bpmn`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ processDescription })
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `BPMN generation failed: ${response.statusText}`)
  }

  return response.text()
}

/**
 * Full pipeline: Upload PDF and get BPMN XML directly
 * POST /api/pipeline/pdf-to-bpmn
 */
export async function pdfToBpmn(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('pdf', file)

  const response = await fetchWithTimeout(
    `${API_BASE_URL}/api/pipeline/pdf-to-bpmn`,
    {
      method: 'POST',
      body: formData
    },
    AI_TIMEOUT
  )

  if (!response.ok) {
    const error: ApiError = await response.json()
    throw new Error(error.details || error.error || `Pipeline failed: ${response.statusText}`)
  }

  return response.text()
}

export default {
  healthCheck,
  analyzePdf,
  generateBpmn,
  pdfToBpmn
}