"use client"

import { useState } from "react"
import { apiFetch } from "@/lib/api"
import { 
  Database, 
  Sparkles, 
  Table as TableIcon, 
  Plus, 
  X, 
  Loader2, 
  Workflow,
  Download,
} from "lucide-react"

interface WarehouseColumn {
  name: string
  type: string
  primary_key?: boolean
  foreign_key?: string
}

interface WarehouseTable {
  name: string
  columns: WarehouseColumn[]
}

interface WarehouseDesign {
  name: string
  normalized: {
    name: string
    tables: WarehouseTable[]
  }
  star: {
    name: string
    tables: WarehouseTable[]
  }
  ddl: {
    normalized: string
    star: string
  }
  source_templates?: Record<string, { tables: string[]; join_keys: string[] }>
}

type Variant = "normalized" | "star"

function downloadText(content: string, fileName: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

export default function WarehousePage() {
  const [description, setDescription] = useState("")
  const [sources, setSources] = useState<string[]>([])
  const [currentSource, setCurrentSource] = useState("")
  const [loading, setLoading] = useState(false)
  const [design, setDesign] = useState<WarehouseDesign | null>(null)
  const [variant, setVariant] = useState<Variant>("normalized")

  const addSource = () => {
    if (currentSource && !sources.includes(currentSource)) {
      setSources([...sources, currentSource])
      setCurrentSource("")
    }
  }

  const removeSource = (s: string) => {
    setSources(sources.filter(item => item !== s))
  }

  const handleDesign = async () => {
    if (!description) return
    setLoading(true)
    setDesign(null)

    try {
      const response = await apiFetch("/create-warehouse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          business_description: description,
          data_sources: sources
        }),
      })

      if (!response.ok) throw new Error("Failed to design warehouse")
      const data = await response.json()
      setDesign(data)
      setVariant("normalized")
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const activeDesign = design ? (variant === "star" ? design.star : design.normalized) : null
  const activeDdl = design ? (variant === "star" ? design.ddl.star : design.ddl.normalized) : ""

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold">AI Data Warehouse Builder</h1>
        <p className="text-muted-foreground mt-2">
          Design your company&apos;s data foundation with automated schema generation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input Panel */}
        <section className="glass p-8 rounded-3xl space-y-6 flex flex-col h-full">
          <div className="space-y-4 flex-1">
            <div className="space-y-2">
              <label className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Business Overview</label>
              <textarea 
                placeholder="Describe your company and what kind of data you need to track... e.g., We are an ecommerce store selling high-end luxury goods."
                className="w-full min-h-[150px] p-4 bg-secondary/50 rounded-2xl border border-border focus:border-primary outline-none transition-all resize-none text-sm leading-relaxed"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-4">
              <label className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Data Sources (Optional)</label>
              <div className="flex gap-2">
                <input 
                  type="text"
                  placeholder="e.g., Shopify, Stripe, PostHog"
                  className="flex-1 px-4 py-2 bg-secondary/50 rounded-xl border border-border focus:border-primary outline-none text-sm"
                  value={currentSource}
                  onChange={(e) => setCurrentSource(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addSource()}
                />
                <button 
                  onClick={addSource}
                  className="p-2 aspect-square bg-secondary rounded-xl hover:bg-secondary/80 transition-all border border-border"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {sources.map(s => (
                  <div key={s} className="px-3 py-1 bg-primary/10 border border-primary/20 text-primary rounded-full text-xs font-bold flex items-center gap-2 group">
                    {s}
                    <button onClick={() => removeSource(s)} className="hover:text-foreground">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button 
            onClick={handleDesign}
            disabled={loading || !description}
            className="w-full mt-8 bg-primary text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:opacity-90 disabled:opacity-50 transition-all shadow-xl shadow-primary/20"
          >
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : (
              <>
                <Sparkles className="w-6 h-6" />
                Build My Warehouse
              </>
            )}
          </button>
        </section>

        {/* Results / Preview Panel */}
        <section className="space-y-6">
          {!design && !loading && (
            <div className="glass p-12 rounded-3xl border-dashed flex flex-col items-center justify-center text-center space-y-4 h-full">
              <Workflow className="w-12 h-12 text-muted-foreground opacity-20" />
              <p className="text-muted-foreground text-sm max-w-xs">Enter your business details to see a live preview of your AI‑engineered data warehouse.</p>
            </div>
          )}

          {loading && (
            <div className="glass p-12 rounded-3xl flex flex-col items-center justify-center text-center space-y-4 h-full">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <p className="text-muted-foreground animate-pulse font-medium">Architecting database structures...</p>
            </div>
          )}

          {design && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-700 h-full">
              <div className="glass p-6 rounded-3xl bg-primary/5 border-primary/20">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold">{activeDesign?.name}</h3>
                  <div className="px-3 py-1 bg-green-500/10 text-green-500 rounded-full text-[10px] font-bold uppercase tracking-widest border border-green-500/20">
                    Optimal Design
                  </div>
                </div>
                <div className="mb-4 flex gap-2">
                  <button
                    onClick={() => setVariant("normalized")}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border ${variant === "normalized" ? "bg-primary text-white border-primary" : "bg-secondary/30 border-border"}`}
                  >
                    Normalized
                  </button>
                  <button
                    onClick={() => setVariant("star")}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border ${variant === "star" ? "bg-primary text-white border-primary" : "bg-secondary/30 border-border"}`}
                  >
                    Star Schema
                  </button>
                </div>
                <p className="text-sm text-muted-foreground italic mb-6">Generated {activeDesign?.tables.length ?? 0} tables for the selected variant.</p>

                {design.source_templates && (
                  <div className="mb-4 rounded-xl border border-border bg-secondary/20 p-4">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Data Source Templates</p>
                    <div className="space-y-2">
                      {Object.entries(design.source_templates).map(([source, template]) => (
                        <div key={source} className="text-xs">
                          <p className="font-semibold capitalize">{source}</p>
                          <p className="text-muted-foreground">Tables: {template.tables.join(", ")}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="space-y-4 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                  {activeDesign?.tables.map((table) => (
                    <div key={table.name} className="glass border-border p-5 rounded-2xl space-y-3">
                      <div className="flex items-center gap-2">
                        <TableIcon className="w-4 h-4 text-primary" />
                        <h4 className="font-bold text-sm uppercase tracking-wide">{table.name}</h4>
                      </div>
                      <div className="grid grid-cols-2 gap-y-2">
                        {table.columns.map((col) => (
                          <div key={col.name} className="flex flex-col">
                            <span className="text-xs font-mono text-foreground flex items-center gap-1">
                              {col.name}
                              {col.primary_key && <span className="text-[9px] text-amber-500">(PK)</span>}
                              {col.foreign_key && <span className="text-[9px] text-blue-500">(FK)</span>}
                            </span>
                            <span className="text-[10px] text-muted-foreground uppercase">{col.type}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 pt-6 border-t border-border flex justify-between items-center">
                  <button className="text-sm font-bold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
                    <Database className="w-4 h-4" />
                    Provision Warehouse
                  </button>
                  <button
                    onClick={() => downloadText(activeDdl, `warehouse-${variant}.sql`)}
                    className="bg-foreground text-background px-6 py-2 rounded-xl font-bold text-sm flex items-center gap-2 hover:opacity-90"
                  >
                    Export SQL DDL
                    <Download className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 rounded-xl border border-border bg-secondary/20 p-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">DDL Preview</p>
                  <pre className="text-xs overflow-x-auto whitespace-pre-wrap">{activeDdl}</pre>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
