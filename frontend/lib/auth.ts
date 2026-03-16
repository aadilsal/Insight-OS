export interface AuthUser {
  user_id: string
  email: string
  name: string
}

const TOKEN_KEY = "insight_auth_token"
const USER_KEY = "insight_auth_user"

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(TOKEN_KEY)
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null

  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function persistAuth(token: string, user: AuthUser): void {
  if (typeof window === "undefined") return
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuth(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem("insight_db_id")
  localStorage.removeItem("insight_schema")
  localStorage.removeItem("insight_query_history")
  localStorage.removeItem("insight_query_favorites")
}

export function buildAuthHeaders(existing?: HeadersInit): HeadersInit {
  const token = getAuthToken()
  const headers = new Headers(existing)
  if (token) {
    headers.set("x-auth-token", token)
  }
  return headers
}
