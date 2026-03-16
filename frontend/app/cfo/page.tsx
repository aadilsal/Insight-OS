"use client"

import { useState, useEffect } from "react"
import { apiFetch } from "@/lib/api"
import { 
  BaggageClaim, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Download, 
  Loader2,
  ChevronRight,
  Target,
  ShieldCheck
} from "lucide-react"

interface CFOReport {
  title: string
  summary: string
  metrics: Record<string, string | number>
  observations: string[]
  recommendations: string[]
  period_comparison?: {
    month_over_month?: {
      previous_period: string
      current_period: string
      change_percent: number | null
    } | null
    quarter_over_quarter?: {
      previous_period: string
      current_period: string
      change_percent: number | null
    } | null
    monthly_revenue?: Array<{ period: string; revenue: number }>
  }
}

interface TableColumn {
  name: string
  type: string
  primary_key?: boolean
  foreign_key?: string
  unique?: boolean
}

interface TableSchema {
  name: string
  columns: TableColumn[]
}

interface Schema {
  tables: TableSchema[]
}

interface CFOJobStatus {
  job_id: string
  status: "queued" | "running" | "completed" | "failed"
  result?: CFOReport
  error?: string
}

export default function CFOPage() {
  const [dbId, setDbId] = useState<string | null>(null)
  const [schema, setSchema] = useState<Schema | null>(null)
  const [loading, setLoading] = useState(false)
  const [report, setReport] = useState<CFOReport | null>(null)
  const [job, setJob] = useState<CFOJobStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const savedId = localStorage.getItem("insight_db_id")
    const savedSchema = localStorage.getItem("insight_schema")
    if (savedId) setDbId(savedId)
    if (savedSchema) setSchema(JSON.parse(savedSchema))
  }, [])

  useEffect(() => {
    if (!job || job.status === "completed" || job.status === "failed") return

    const interval = window.setInterval(async () => {
      try {
        const response = await apiFetch(`/jobs/${job.job_id}`)
        if (!response.ok) return
        const data = (await response.json()) as CFOJobStatus
        setJob(data)

        if (data.status === "completed" && data.result) {
          setReport(data.result)
          setLoading(false)
        }

        if (data.status === "failed") {
          setError(data.error ?? "CFO background job failed")
          setLoading(false)
        }
      } catch {
        // Continue polling.
      }
    }, 1500)

    return () => window.clearInterval(interval)
  }, [job])

  const generateReport = async () => {
    if (!dbId || !schema) return

    setLoading(true)
    setError(null)
    setReport(null)

    try {
      const response = await apiFetch("/cfo-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          db_id: dbId,
          schema: schema
        }),
      })

      if (!response.ok) throw new Error("Failed to generate CFO report")
      const data = await response.json()
      setReport(data)
      setJob(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred")
    } finally {
      setLoading(false)
    }
  }

  const generateReportInBackground = async () => {
    if (!dbId || !schema) return

    setLoading(true)
    setError(null)
    setReport(null)

    try {
      const response = await apiFetch("/jobs/cfo-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          db_id: dbId,
          schema,
        }),
      })

      if (!response.ok) throw new Error("Failed to queue CFO report job")
      const data = (await response.json()) as Pick<CFOJobStatus, "job_id" | "status">
      setJob({ job_id: data.job_id, status: data.status })
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred")
      setLoading(false)
    }
  }

  const handleExportPdf = () => {
    if (!report) return
    const popup = window.open("", "_blank", "width=900,height=700")
    if (!popup) return

    popup.document.write(`
      <html>
        <head>
          <title>${report.title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
            h1, h2, h3 { margin: 0 0 12px; }
            .section { margin-bottom: 24px; }
            .chip { display: inline-block; padding: 6px 10px; border: 1px solid #ccc; border-radius: 12px; margin-right: 8px; }
          </style>
        </head>
        <body>
          <h1>${report.title}</h1>
          <p>${report.summary}</p>
          <div class="section">
            <h2>Metrics</h2>
            ${Object.entries(report.metrics).map(([k, v]) => `<div><strong>${k}:</strong> ${v}</div>`).join("")}
          </div>
          <div class="section">
            <h2>Observations</h2>
            <ul>${report.observations.map((o) => `<li>${o}</li>`).join("")}</ul>
          </div>
          <div class="section">
            <h2>Recommendations</h2>
            <ul>${report.recommendations.map((r) => `<li>${r}</li>`).join("")}</ul>
          </div>
        </body>
      </html>
    `)
    popup.document.close()
    popup.focus()
    popup.print()
  }

  if (!dbId) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <BaggageClaim className="w-12 h-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Ready for CFO Analysis</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Once you upload your financial data, we can generate a board-level report for you.
        </p>
        <button 
          onClick={() => window.location.href = '/upload'}
          className="bg-primary text-white px-6 py-2 rounded-full font-medium"
        >
          Go to Upload
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">AI CFO Mode</h1>
          <p className="text-muted-foreground mt-2">
            Executive-level financial analysis and board-level reporting.
          </p>
        </div>
        {!report && (
          <div className="flex gap-2">
            <button 
              onClick={generateReport}
              disabled={loading}
              className="bg-primary text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-primary/20"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Generate Report"}
            </button>
            <button
              onClick={generateReportInBackground}
              disabled={loading}
              className="bg-secondary px-6 py-3 rounded-xl font-bold text-sm hover:bg-secondary/80 transition-all border border-border"
            >
              Run in Background
            </button>
          </div>
        )}
      </div>

      {job && (
        <div className="p-4 rounded-xl border border-border bg-secondary/20 text-sm">
          Background job {job.job_id.slice(0, 8)} status: <span className="font-semibold">{job.status}</span>
        </div>
      )}

      {!report && !loading && (
        <div className="glass p-12 rounded-3xl text-center space-y-6">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <BaggageClaim className="w-10 h-10 text-primary" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h3 className="text-xl font-bold">Activate Financial Intelligence</h3>
            <p className="text-muted-foreground text-sm">
              Our system will automatically detect financial tables, calculate core KPIs, 
              and generate executive insights for your board of directors.
            </p>
          </div>
        </div>
      )}

      {loading && (
        <div className="glass p-12 rounded-3xl flex flex-col items-center justify-center space-y-4">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <p className="text-muted-foreground animate-pulse font-medium">Analyzing financial structures and generating insights...</p>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {report && (
        <div className="space-y-8 animate-in fade-in zoom-in-95 duration-700">
          {/* Executive Summary */}
          <section className="glass p-8 rounded-3xl border-primary/20 bg-primary/2 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <ShieldCheck className="w-24 h-24" />
            </div>
            <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start">
              <div className="flex-1 space-y-4">
                <h2 className="text-2xl font-bold">{report.title}</h2>
                <div className="p-4 bg-background/50 rounded-xl border border-border italic text-sm text-foreground/80 leading-relaxed">
                  &quot;{report.summary}&quot;
                </div>
              </div>
              <button onClick={handleExportPdf} className="flex items-center gap-2 px-6 py-3 bg-secondary rounded-xl font-bold text-sm hover:bg-secondary/80 transition-all border border-border">
                <Download className="w-4 h-4" />
                Export PDF
              </button>
            </div>
          </section>

          {(report.period_comparison?.month_over_month || report.period_comparison?.quarter_over_quarter) && (
            <section className="glass p-6 rounded-2xl space-y-4">
              <h3 className="text-lg font-bold">Period Comparison</h3>
              {report.period_comparison?.month_over_month && (
                <div className="text-sm">
                  <p className="font-semibold">Month-over-Month</p>
                  <p className="text-muted-foreground">
                    {report.period_comparison.month_over_month.previous_period} to {report.period_comparison.month_over_month.current_period}
                  </p>
                  <p className="text-primary font-bold">
                    {report.period_comparison.month_over_month.change_percent === null
                      ? "N/A"
                      : `${report.period_comparison.month_over_month.change_percent}%`}
                  </p>
                </div>
              )}
              {report.period_comparison?.quarter_over_quarter && (
                <div className="text-sm">
                  <p className="font-semibold">Quarter-over-Quarter</p>
                  <p className="text-muted-foreground">
                    {report.period_comparison.quarter_over_quarter.previous_period} to {report.period_comparison.quarter_over_quarter.current_period}
                  </p>
                  <p className="text-primary font-bold">
                    {report.period_comparison.quarter_over_quarter.change_percent === null
                      ? "N/A"
                      : `${report.period_comparison.quarter_over_quarter.change_percent}%`}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Object.entries(report.metrics).map(([label, value]) => (
              <div key={label} className="glass p-6 rounded-2xl border-l-4 border-primary">
                <p className="text-muted-foreground text-xs font-bold uppercase tracking-widest">{label}</p>
                <h4 className="text-2xl font-bold mt-2">{value}</h4>
                <div className="flex items-center gap-1 text-green-500 text-xs mt-2 font-medium">
                  <TrendingUp className="w-3 h-3" />
                  +12.5% increase
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Observations */}
            <section className="glass p-8 rounded-3xl space-y-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-500" />
                Key Observations
              </h3>
              <div className="space-y-4">
                {report.observations.map((obs: string, i: number) => (
                  <div key={i} className="flex gap-3 group">
                    <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                    <p className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">{obs}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Recommendations */}
            <section className="glass p-8 rounded-3xl space-y-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" />
                Strategic Recommendations
              </h3>
              <div className="space-y-4">
                {report.recommendations.map((rec: string, i: number) => (
                  <div key={i} className="flex gap-3 group bg-background/30 p-3 rounded-xl border border-transparent hover:border-green-500/20 hover:bg-green-500/5 transition-all">
                    <ChevronRight className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                    <p className="text-sm font-medium">{rec}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
