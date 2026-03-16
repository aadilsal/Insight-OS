"use client"

import { useEffect, useState } from "react"
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2, FlaskConical } from "lucide-react"
import { cn } from "@/lib/utils"
import { apiFetch } from "@/lib/api"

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

interface TableRelationship {
  from: string
  to: string
  type: string
}

interface Schema {
  tables: TableSchema[]
  relationships: TableRelationship[]
  quality_checks?: QualityCheck[]
}

interface QualityCheck {
  type: string
  severity: "error" | "warning" | "info"
  table: string | null
  details: string[]
  message: string
}

interface UploadResult {
  filename: string
  db_id: string
  schema: Schema
}

interface PreviewResult {
  filename: string
  schema: Schema
}

interface JobStatus {
  job_id: string
  status: "queued" | "running" | "completed" | "failed"
  result?: UploadResult
  error?: string
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [previewing, setPreviewing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [job, setJob] = useState<JobStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!job || job.status === "completed" || job.status === "failed") return

    const interval = window.setInterval(async () => {
      try {
        const response = await apiFetch(`/jobs/${job.job_id}`)
        if (!response.ok) return
        const data = (await response.json()) as JobStatus
        setJob(data)

        if (data.status === "completed" && data.result) {
          setResult(data.result)
          localStorage.setItem("insight_db_id", data.result.db_id)
          localStorage.setItem("insight_schema", JSON.stringify(data.result.schema))
        }

        if (data.status === "failed") {
          setError(data.error ?? "Background upload failed")
        }
      } catch {
        // Polling failures are non-fatal and retried on next interval.
      }
    }, 1500)

    return () => window.clearInterval(interval)
  }, [job])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      if (selectedFile.name.endsWith('.sql')) {
        setFile(selectedFile)
        setPreview(null)
        setResult(null)
        setError(null)
      } else {
        setError("Please select a valid .sql file")
        setFile(null)
      }
    }
  }

  const handleLoadSample = async () => {
    try {
      const response = await fetch("/sample_ecommerce.sql")
      const content = await response.text()
      const sampleFile = new File([content], "sample_ecommerce.sql", { type: "text/sql" })
      setFile(sampleFile)
      setPreview(null)
      setResult(null)
      setError(null)
    } catch {
      setError("Unable to load sample dataset")
    }
  }

  const handlePreview = async () => {
    if (!file) return

    setPreviewing(true)
    setError(null)
    setResult(null)

    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await apiFetch("/preview-sql", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to preview SQL file")
      }

      const data = await response.json()
      setPreview(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred during preview")
    } finally {
      setPreviewing(false)
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)
    setError(null)
    setResult(null)

    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await apiFetch("/upload-sql", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to upload SQL file")
      }

      const data = await response.json()
      setResult(data)
      setJob(null)

      // Save db_id and schema for local session
      localStorage.setItem("insight_db_id", data.db_id)
      localStorage.setItem("insight_schema", JSON.stringify(data.schema))
      
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred during upload")
    } finally {
      setUploading(false)
    }
  }

  const handleUploadInBackground = async () => {
    if (!file) return

    setUploading(true)
    setError(null)
    setResult(null)

    const formData = new FormData()
    formData.append("file", file)

    try {
      const response = await apiFetch("/jobs/upload-sql", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to queue upload job")
      }

      const data = (await response.json()) as Pick<JobStatus, "job_id" | "status">
      setJob({ job_id: data.job_id, status: data.status })
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred during upload")
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">SQL Database Upload</h1>
        <p className="text-muted-foreground mt-2">
          Upload a SQL dump to simulate your database and start generating insights.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className={cn(
          "glass p-12 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed transition-all",
          file ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
        )}>
          <Upload className={cn("w-12 h-12 mb-4", file ? "text-primary" : "text-muted-foreground")} />
          <h3 className="text-lg font-semibold mb-2">
            {file ? file.name : "Drag & drop your SQL file"}
          </h3>
          <p className="text-sm text-muted-foreground mb-6">
            Supported formats: .sql (PostgreSQL, MySQL, SQLite)
          </p>
          <div className="mb-6 flex gap-2">
            <a
              href="/sample_ecommerce.sql"
              download
              className="text-sm font-semibold text-primary hover:underline"
            >
              Download sample SQL file
            </a>
            <button
              onClick={handleLoadSample}
              className="text-sm font-semibold text-blue-400 hover:underline"
            >
              Load sample dataset
            </button>
          </div>
          
          <input 
            type="file" 
            id="sql-upload" 
            className="hidden" 
            accept=".sql" 
            onChange={handleFileChange}
          />
          <label 
            htmlFor="sql-upload"
            className="px-6 py-2 rounded-full border border-border hover:bg-secondary transition-all cursor-pointer font-medium"
          >
            {file ? "Change File" : "Select File"}
          </label>

          {file && (
            <div className="mt-6 flex w-full max-w-xs gap-2">
              <button
                onClick={handlePreview}
                disabled={previewing}
                className="flex-1 bg-blue-500/20 text-blue-300 py-3 rounded-xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 border border-blue-500/20"
              >
                {previewing ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                Preview
              </button>
              <button
                onClick={handleUpload}
                disabled={uploading || !preview}
                className="flex-1 bg-primary text-primary-foreground py-3 rounded-xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {uploading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Init...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Initialize
                  </>
                )}
              </button>
              <button
                onClick={handleUploadInBackground}
                disabled={uploading || !preview}
                className="flex-1 bg-secondary text-foreground py-3 rounded-xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-2 border border-border disabled:opacity-50"
              >
                Background
              </button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="glass p-6 rounded-2xl">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" />
              Upload Status
            </h3>
            
            {!file && !preview && !result && !error && (
              <p className="text-muted-foreground text-sm">
                No file selected. Please upload a SQL dump to proceed.
              </p>
            )}

            {preview && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm">
                  <FlaskConical className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="font-bold">Schema Preview Ready</p>
                    <p className="opacity-80">Detected {preview.schema.tables.length} tables before initialization.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Schema Quality Checks</p>
                  {(preview.schema.quality_checks ?? []).length === 0 ? (
                    <p className="text-sm text-green-400">No quality issues detected.</p>
                  ) : (
                    <div className="space-y-2">
                      {(preview.schema.quality_checks ?? []).map((check, idx) => (
                        <div key={`${check.type}-${idx}`} className="p-3 rounded-lg border border-border bg-secondary/30 text-sm">
                          <p className="font-semibold capitalize">{check.severity}: {check.type.replace(/_/g, " ")}</p>
                          <p className="text-muted-foreground">{check.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            {job && (
              <div className="p-4 rounded-xl border border-border bg-secondary/20 text-sm space-y-1">
                <p className="font-semibold">Background Job: {job.job_id.slice(0, 8)}</p>
                <p className="text-muted-foreground">Status: {job.status}</p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-500 text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="font-bold">Initialization Successful</p>
                    <p className="opacity-80">Extracted {result.schema.tables.length} tables and {result.schema.relationships.length} relationships.</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Extracted Tables</p>
                  <div className="flex flex-wrap gap-2">
                    {result.schema.tables.map((table) => (
                      <div key={table.name} className="px-3 py-1 rounded-full bg-secondary text-xs font-mono">
                        {table.name} ({table.columns.length})
                      </div>
                    ))}
                  </div>
                </div>

                <button 
                  onClick={() => window.location.href = '/query'}
                  className="w-full py-2 rounded-xl border border-primary text-primary hover:bg-primary/10 transition-all text-sm font-semibold"
                >
                  Go to Query Interface
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
