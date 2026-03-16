"use client"

import { useMemo, useState } from "react"
import { CheckCircle2, Database, Globe, RefreshCw, Save, Settings2, Shield } from "lucide-react"
import { LOCAL_API_BASE, getDefaultApiBaseUrl } from "@/lib/api"

type EnvMode = "local" | "staging" | "production"

function getStoredString(key: string): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(key)
}

function getInitialApiBaseUrl(): string {
  const stored = getStoredString("insight_api_base")?.trim()
  return stored || getDefaultApiBaseUrl()
}

function getInitialEnvMode(): EnvMode {
  const stored = getStoredString("insight_env_mode")
  if (stored === "local" || stored === "staging" || stored === "production") {
    return stored
  }
  return "local"
}

function getInitialBoolean(key: string, fallback: boolean): boolean {
  const stored = getStoredString(key)
  if (stored === null) return fallback
  return stored === "true"
}

export default function SettingsPage() {
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(getInitialApiBaseUrl)
  const [envMode, setEnvMode] = useState<EnvMode>(getInitialEnvMode)
  const [safeMode, setSafeMode] = useState<boolean>(() => getInitialBoolean("insight_safe_mode", true))
  const [autoSaveQueryHistory, setAutoSaveQueryHistory] = useState<boolean>(() =>
    getInitialBoolean("insight_query_history_enabled", true),
  )
  const [saved, setSaved] = useState(false)

  const endpointPreview = useMemo(() => {
    const base = apiBaseUrl.replace(/\/$/, "")
    return {
      upload: `${base}/upload-sql`,
      query: `${base}/query`,
      cfo: `${base}/cfo-report`,
    }
  }, [apiBaseUrl])

  const saveSettings = () => {
    localStorage.setItem("insight_api_base", apiBaseUrl.trim() || getDefaultApiBaseUrl())
    localStorage.setItem("insight_env_mode", envMode)
    localStorage.setItem("insight_safe_mode", String(safeMode))
    localStorage.setItem("insight_query_history_enabled", String(autoSaveQueryHistory))
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1500)
  }

  const resetDefaults = () => {
    setApiBaseUrl(getDefaultApiBaseUrl())
    setEnvMode("local")
    setSafeMode(true)
    setAutoSaveQueryHistory(true)
  }

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-2">
          Configure runtime behavior for API connectivity, safety, and session storage.
        </p>
      </div>

      <section className="glass p-8 rounded-3xl space-y-6">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Globe className="w-5 h-5 text-primary" />
          API Connection
        </h2>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground">Backend Base URL</label>
          <input
            value={apiBaseUrl}
            onChange={(e) => setApiBaseUrl(e.target.value)}
            placeholder={LOCAL_API_BASE}
            className="w-full px-4 py-3 bg-secondary/50 rounded-xl border border-border focus:border-primary outline-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(["local", "staging", "production"] as EnvMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setEnvMode(mode)}
              className={`px-4 py-3 rounded-xl border text-sm font-semibold capitalize transition-all ${
                envMode === mode
                  ? "bg-primary text-white border-primary"
                  : "bg-secondary/40 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="bg-secondary/30 rounded-xl border border-border p-4">
            <p className="text-muted-foreground mb-2">Upload endpoint</p>
            <p className="font-mono break-all">{endpointPreview.upload}</p>
          </div>
          <div className="bg-secondary/30 rounded-xl border border-border p-4">
            <p className="text-muted-foreground mb-2">Query endpoint</p>
            <p className="font-mono break-all">{endpointPreview.query}</p>
          </div>
          <div className="bg-secondary/30 rounded-xl border border-border p-4">
            <p className="text-muted-foreground mb-2">CFO endpoint</p>
            <p className="font-mono break-all">{endpointPreview.cfo}</p>
          </div>
        </div>
      </section>

      <section className="glass p-8 rounded-3xl space-y-6">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          Behavior
        </h2>

        <label className="flex items-center justify-between bg-secondary/30 border border-border rounded-xl px-4 py-3">
          <span className="font-medium">Safe mode</span>
          <input
            type="checkbox"
            checked={safeMode}
            onChange={(e) => setSafeMode(e.target.checked)}
            className="w-5 h-5"
          />
        </label>

        <label className="flex items-center justify-between bg-secondary/30 border border-border rounded-xl px-4 py-3">
          <span className="font-medium">Save query history locally</span>
          <input
            type="checkbox"
            checked={autoSaveQueryHistory}
            onChange={(e) => setAutoSaveQueryHistory(e.target.checked)}
            className="w-5 h-5"
          />
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={saveSettings}
            className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:opacity-90 transition-all flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Settings
          </button>
          <button
            onClick={resetDefaults}
            className="px-6 py-3 bg-secondary rounded-xl border border-border font-bold hover:bg-secondary/80 transition-all flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Reset Defaults
          </button>
        </div>

        {saved && (
          <div className="flex items-center gap-2 text-green-500 text-sm font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Settings saved.
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass p-6 rounded-2xl">
          <h3 className="font-bold flex items-center gap-2 mb-2">
            <Settings2 className="w-4 h-4 text-primary" /> Runtime Profile
          </h3>
          <p className="text-sm text-muted-foreground">Current mode: {envMode}</p>
        </div>
        <div className="glass p-6 rounded-2xl">
          <h3 className="font-bold flex items-center gap-2 mb-2">
            <Database className="w-4 h-4 text-primary" /> Storage
          </h3>
          <p className="text-sm text-muted-foreground">
            Query history: {autoSaveQueryHistory ? "enabled" : "disabled"}
          </p>
        </div>
        <div className="glass p-6 rounded-2xl">
          <h3 className="font-bold flex items-center gap-2 mb-2">
            <Shield className="w-4 h-4 text-primary" /> Safety
          </h3>
          <p className="text-sm text-muted-foreground">Safe mode: {safeMode ? "on" : "off"}</p>
        </div>
      </section>
    </div>
  )
}
