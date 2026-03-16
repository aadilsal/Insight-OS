export const LOCAL_API_BASE = "http://localhost:8000"
export const PRODUCTION_API_BASE = "/api"

import { buildAuthHeaders } from "@/lib/auth"

function normalizeBaseUrl(value: string): string {
  if (value === PRODUCTION_API_BASE) {
    return value
  }

  return value.replace(/\/$/, "")
}

export function getDefaultApiBaseUrl(): string {
  const configuredBase = process.env.NEXT_PUBLIC_API_BASE_URL?.trim()
  if (configuredBase) {
    return normalizeBaseUrl(configuredBase)
  }

  if (process.env.NODE_ENV === "production") {
    return PRODUCTION_API_BASE
  }

  return LOCAL_API_BASE
}

export function getApiBaseUrl(): string {
  const fallbackBase = getDefaultApiBaseUrl()

  if (typeof window === "undefined") {
    return fallbackBase
  }

  const stored = localStorage.getItem("insight_api_base")?.trim()
  if (!stored) {
    return fallbackBase
  }

  return normalizeBaseUrl(stored)
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`
  return `${getApiBaseUrl()}${normalizedPath}`
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const headers = buildAuthHeaders(init?.headers)
  return fetch(buildApiUrl(path), {
    ...init,
    headers,
  })
}
