"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { getAuthToken } from "@/lib/auth"

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const token = getAuthToken()
  const isSignInRoute = pathname === "/signin"
  const isAllowed = (!token && isSignInRoute) || (Boolean(token) && !isSignInRoute)

  useEffect(() => {
    if (!token && !isSignInRoute) {
      router.replace("/signin")
      return
    }

    if (token && isSignInRoute) {
      router.replace("/")
    }
  }, [isSignInRoute, router, token])

  if (!isAllowed) {
    return <div className="min-h-[40vh] flex items-center justify-center text-sm text-muted-foreground">Checking authentication...</div>
  }

  return <>{children}</>
}
