"use client"

import { FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { persistAuth } from "@/lib/auth"
import { buildApiUrl } from "@/lib/api"

interface SignInResponse {
  token: string
  user: {
    user_id: string
    email: string
    name: string
  }
}

export default function SignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!email.trim()) return

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(buildApiUrl("/auth/sign-in"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name }),
      })

      if (!response.ok) {
        throw new Error("Sign-in failed")
      }

      const data = (await response.json()) as SignInResponse
      persistAuth(data.token, data.user)
      router.replace("/")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <form onSubmit={onSubmit} className="w-full max-w-md glass p-8 rounded-3xl space-y-5">
        <div>
          <h1 className="text-2xl font-bold">Sign In</h1>
          <p className="text-sm text-muted-foreground mt-1">Use your work email to create a secured session.</p>
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-secondary/50 rounded-xl border border-border focus:border-primary outline-none"
            placeholder="name@company.com"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Display Name (Optional)</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 bg-secondary/50 rounded-xl border border-border focus:border-primary outline-none"
            placeholder="Jane Analyst"
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <button
          disabled={loading}
          type="submit"
          className="w-full bg-primary text-white py-3 rounded-xl font-semibold disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  )
}
