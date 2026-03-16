"use client"

import { useMemo, useState } from "react"
import { AlertCircle, CheckCircle2, ClipboardCopy, LifeBuoy, Mail, MessageSquareText, ShieldCheck, Wrench } from "lucide-react"

export default function SupportPage() {
  const [subject, setSubject] = useState("")
  const [message, setMessage] = useState("")
  const [sent, setSent] = useState(false)

  const diagnosticText = useMemo(() => {
    const dbId = typeof window !== "undefined" ? localStorage.getItem("insight_db_id") : ""
    return [
      "InsightOS Support Diagnostics",
      `Date: ${new Date().toISOString()}`,
      `User Agent: ${typeof navigator !== "undefined" ? navigator.userAgent : "unknown"}`,
      `Current DB ID: ${dbId || "not set"}`,
      "Recent issue: ",
    ].join("\n")
  }, [])

  const copyDiagnostics = async () => {
    await navigator.clipboard.writeText(diagnosticText)
  }

  const submitSupport = () => {
    setSent(true)
    window.setTimeout(() => setSent(false), 1500)
  }

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold">Support</h1>
        <p className="text-muted-foreground mt-2">
          Get help with setup, API connectivity, SQL uploads, and analysis workflows.
        </p>
      </div>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass p-6 rounded-2xl space-y-2">
          <LifeBuoy className="w-5 h-5 text-primary" />
          <h3 className="font-bold">General Help</h3>
          <p className="text-sm text-muted-foreground">Start with the docs folder for run and deployment steps.</p>
        </div>
        <div className="glass p-6 rounded-2xl space-y-2">
          <Wrench className="w-5 h-5 text-primary" />
          <h3 className="font-bold">Troubleshooting</h3>
          <p className="text-sm text-muted-foreground">Use diagnostics below to report environment and runtime context.</p>
        </div>
        <div className="glass p-6 rounded-2xl space-y-2">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <h3 className="font-bold">Security</h3>
          <p className="text-sm text-muted-foreground">Only SELECT is allowed for user queries by backend safety rules.</p>
        </div>
      </section>

      <section className="glass p-8 rounded-3xl space-y-6">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <MessageSquareText className="w-5 h-5 text-primary" />
          Submit a Support Request
        </h2>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground">Subject</label>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Example: Upload page shows Failed to fetch"
            className="w-full px-4 py-3 bg-secondary/50 rounded-xl border border-border focus:border-primary outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-semibold text-muted-foreground">Message</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe steps to reproduce, expected behavior, and actual behavior."
            className="w-full min-h-[140px] px-4 py-3 bg-secondary/50 rounded-xl border border-border focus:border-primary outline-none resize-none"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={submitSupport}
            disabled={!subject || !message}
            className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all"
          >
            Send Request
          </button>
          <a
            href="mailto:support@insightos.dev"
            className="px-6 py-3 bg-secondary rounded-xl border border-border font-bold hover:bg-secondary/80 transition-all flex items-center gap-2"
          >
            <Mail className="w-4 h-4" />
            Email Support
          </a>
        </div>

        {sent && (
          <div className="flex items-center gap-2 text-green-500 text-sm font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Support request recorded locally.
          </div>
        )}
      </section>

      <section className="glass p-8 rounded-3xl space-y-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-primary" />
            Diagnostics
          </h2>
          <button
            onClick={copyDiagnostics}
            className="px-4 py-2 rounded-lg border border-border bg-secondary/40 hover:bg-secondary/70 transition-all text-sm font-semibold flex items-center gap-2"
          >
            <ClipboardCopy className="w-4 h-4" />
            Copy Diagnostics
          </button>
        </div>
        <pre className="bg-secondary/30 border border-border rounded-xl p-4 text-xs text-muted-foreground overflow-x-auto">
{diagnosticText}
        </pre>
      </section>
    </div>
  )
}
