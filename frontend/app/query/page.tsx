"use client"

import { useEffect, useMemo, useState } from "react"
import { Search, Play, FileTerminal, Table as TableIcon, Loader2, AlertCircle, BarChart2, History, Download, ScanSearch, Star, StarOff, ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Visualizer } from "@/components/Visualizer"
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

interface Schema {
  tables: TableSchema[]
}

interface HistoryItem {
  _id: string
  question: string
  sql: string
  createdAt: number
}

type QueryResult = Record<string, string | number | boolean | null>
type QueryPlanRow = Record<string, string | number | boolean | null>

const QUERY_TEMPLATES = [
  "Show top 10 rows from the main table",
  "What is total revenue by month?",
  "List customers with highest order value",
  "Show count of records by status",
]

type SortDirection = "asc" | "desc"

export default function QueryPage() {
  const [dbId, setDbId] = useState<string | null>(null)
  const [schema, setSchema] = useState<Schema | null>(null)
  const [question, setQuestion] = useState("")
  const [generating, setGenerating] = useState(false)
  const [executing, setExecuting] = useState(false)
  const [explaining, setExplaining] = useState(false)
  const [showVisualizer, setShowVisualizer] = useState(true)
  const [sql, setSql] = useState("")
  const [results, setResults] = useState<QueryResult[] | null>(null)
  const [plan, setPlan] = useState<QueryPlanRow[] | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [favorites, setFavorites] = useState<string[]>([])
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const savedId = localStorage.getItem("insight_db_id")
    const savedSchema = localStorage.getItem("insight_schema")
    const savedHistory = localStorage.getItem("insight_query_history")
    const savedFavorites = localStorage.getItem("insight_query_favorites")
    if (savedId) setDbId(savedId)
    if (savedSchema) setSchema(JSON.parse(savedSchema))
    if (savedHistory) setHistory(JSON.parse(savedHistory))
    if (savedFavorites) setFavorites(JSON.parse(savedFavorites))
  }, [])

  const handleGenerate = async () => {
    if (!question || !dbId || !schema) return

    setGenerating(true)
    setError(null)
    setSql("")
    setResults(null)
    setPlan(null)

    try {
      const response = await apiFetch("/generate-sql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          db_id: dbId,
          question: question,
          schema: schema
        }),
      })

      if (!response.ok) throw new Error("Failed to generate SQL")
      const data = await response.json()
      setSql(data.sql)
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setGenerating(false)
    }
  }

  const handleExecute = async () => {
    if (!sql || !dbId) return

    setExecuting(true)
    setError(null)

    try {
      const response = await apiFetch("/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          db_id: dbId,
          sql: sql
        }),
      })

      if (!response.ok) throw new Error("Query execution failed")
      const data = await response.json()
      setResults(data.results)
      setCurrentPage(1)

      const nextItem: HistoryItem = {
        _id: `${Date.now()}`,
        question,
        sql,
        createdAt: Date.now(),
      }
      const nextHistory = [nextItem, ...history].slice(0, 25)
      setHistory(nextHistory)
      localStorage.setItem("insight_query_history", JSON.stringify(nextHistory))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query execution failed")
    } finally {
      setExecuting(false)
    }
  }

  const handleExplain = async () => {
    if (!sql || !dbId) return

    setExplaining(true)
    setError(null)

    try {
      const response = await apiFetch("/query-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          db_id: dbId,
          sql,
        }),
      })

      if (!response.ok) throw new Error("Failed to generate query plan")
      const data = await response.json()
      setPlan(data.plan)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate query plan")
    } finally {
      setExplaining(false)
    }
  }

  const handleExportCsv = () => {
    if (!results || results.length === 0) return

    const headers = Object.keys(results[0])
    const escapeCell = (value: unknown) => {
      const asText = String(value ?? "")
      if (asText.includes(",") || asText.includes("\n") || asText.includes('"')) {
        return `"${asText.replace(/"/g, '""')}"`
      }
      return asText
    }

    const rows = results.map((row) => headers.map((header) => escapeCell(row[header])).join(","))
    const csv = [headers.join(","), ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `insight-query-${Date.now()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const toggleFavorite = () => {
    if (!sql) return
    const isFav = favorites.includes(sql)
    const next = isFav ? favorites.filter((f) => f !== sql) : [sql, ...favorites].slice(0, 25)
    setFavorites(next)
    localStorage.setItem("insight_query_favorites", JSON.stringify(next))
  }

  const planHints = useMemo(() => {
    if (!plan || plan.length === 0) return []
    const details = plan
      .map((row) => String(row.detail ?? row.DETAIL ?? ""))
      .filter(Boolean)
      .map((d) => d.toLowerCase())

    const hints: string[] = []
    if (details.some((d) => d.includes("scan"))) {
      hints.push("Potential full table scan detected. Consider adding indexed filters.")
    }
    if (details.some((d) => d.includes("temp b-tree") || d.includes("use temp"))) {
      hints.push("Temporary B-Tree usage detected. Sorting or grouping may be expensive.")
    }
    if (details.some((d) => d.includes("search"))) {
      hints.push("Indexed search operation detected, which is generally efficient.")
    }

    return hints.length ? hints : ["No obvious cost issues detected from SQLite query plan output."]
  }, [plan])

  const sortedResults = useMemo(() => {
    if (!results) return []
    if (!sortKey) return results

    return [...results].sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (av === bv) return 0

      const aNum = typeof av === "number" ? av : Number(av)
      const bNum = typeof bv === "number" ? bv : Number(bv)
      const numericSort = Number.isFinite(aNum) && Number.isFinite(bNum)

      const compare = numericSort
        ? aNum - bNum
        : String(av ?? "").localeCompare(String(bv ?? ""), undefined, { sensitivity: "base" })

      return sortDirection === "asc" ? compare : -compare
    })
  }, [results, sortKey, sortDirection])

  const totalPages = useMemo(() => {
    if (!sortedResults.length) return 1
    return Math.max(1, Math.ceil(sortedResults.length / pageSize))
  }, [sortedResults.length, pageSize])

  const paginatedResults = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return sortedResults.slice(start, start + pageSize)
  }, [sortedResults, currentPage, pageSize])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  if (!dbId) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <AlertCircle className="w-12 h-12 text-muted-foreground" />
        <h2 className="text-xl font-semibold">No Database Loaded</h2>
        <p className="text-muted-foreground">Please upload a SQL file first to start querying.</p>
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
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
      <div className="lg:col-span-3 space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Natural Language Query</h1>
          <p className="text-muted-foreground mt-2">
            Ask questions about your data in English and get SQL generated automatically.
          </p>
        </div>

        <div className="glass p-4 rounded-2xl">
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-3 font-semibold">Saved Query Templates</p>
          <div className="flex flex-wrap gap-2">
            {QUERY_TEMPLATES.map((template) => (
              <button
                key={template}
                onClick={() => setQuestion(template)}
                className="px-3 py-2 rounded-full text-xs border border-border bg-secondary/30 hover:bg-secondary/70 transition-all"
              >
                {template}
              </button>
            ))}
          </div>
        </div>

      <div className="flex flex-col gap-6">
        {/* Input area */}
        <div className="glass p-6 rounded-2xl">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <input 
                type="text"
                placeholder="e.g., Show me total revenue by month"
                className="w-full pl-12 pr-4 py-4 bg-secondary/50 rounded-xl border border-border focus:border-primary outline-none transition-all"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
              />
            </div>
            <button 
              onClick={handleGenerate}
              disabled={generating || !question}
              className="bg-primary text-white px-8 rounded-xl font-bold hover:opacity-90 disabled:opacity-50 transition-all flex items-center gap-2"
            >
              {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : "Generate SQL"}
            </button>
          </div>
        </div>

        {/* Generated SQL area */}
        {sql && (
          <div className="glass p-6 rounded-2xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <FileTerminal className="w-5 h-5 text-primary" />
                Generated SQL
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={toggleFavorite}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg hover:bg-amber-500/20 transition-all font-medium"
                >
                  {favorites.includes(sql) ? <StarOff className="w-4 h-4" /> : <Star className="w-4 h-4" />}
                  {favorites.includes(sql) ? "Unfavorite" : "Favorite"}
                </button>
                <button
                  onClick={handleExecute}
                  disabled={executing}
                  className="flex items-center gap-2 px-4 py-2 bg-green-500/10 text-green-500 border border-green-500/20 rounded-lg hover:bg-green-500/20 transition-all font-medium"
                >
                  {executing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  Run Query
                </button>
                <button
                  onClick={handleExplain}
                  disabled={explaining}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-lg hover:bg-blue-500/20 transition-all font-medium"
                >
                  {explaining ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />}
                  Explain Plan
                </button>
              </div>
            </div>
            <pre className="p-4 bg-secondary rounded-xl font-mono text-sm overflow-x-auto border border-border">
              {sql}
            </pre>
          </div>
        )}

        {plan && (
          <div className="glass p-6 rounded-2xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <ScanSearch className="w-5 h-5 text-blue-400" />
              Query Plan ({plan.length} rows)
            </h3>
            <div className="space-y-2">
              {planHints.map((hint) => (
                <p key={hint} className="text-sm text-blue-300">- {hint}</p>
              ))}
            </div>
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-secondary/50 text-muted-foreground font-medium uppercase tracking-wider">
                  <tr>
                    {plan.length > 0 && Object.keys(plan[0]).map((key) => (
                      <th key={key} className="px-4 py-3 border-b border-border">{key}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {plan.map((row, i) => (
                    <tr key={i} className="hover:bg-secondary/30 transition-colors">
                      {Object.values(row).map((val, j) => (
                        <td key={j} className="px-4 py-3">{val?.toString() || ""}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Results and Visualizer side by side or tabs */}
        {results && (
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowVisualizer(false)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all border",
                  !showVisualizer ? "bg-primary text-white border-primary" : "glass text-muted-foreground border-border"
                )}
              >
                <TableIcon className="w-4 h-4" />
                Data Table
              </button>
              <button 
                onClick={() => setShowVisualizer(true)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all border",
                  showVisualizer ? "bg-primary text-white border-primary" : "glass text-muted-foreground border-border"
                )}
              >
                <BarChart2 className="w-4 h-4" />
                Visualization
              </button>
            </div>

            {showVisualizer && results.length > 0 && results[0] && Object.values(results[0]).some(v => typeof v === 'number') ? (
              <Visualizer data={results} className="animate-in fade-in zoom-in-95 duration-500" />
            ) : showVisualizer && (
              <div className="glass p-12 rounded-3xl text-center space-y-4 border-dashed">
                <BarChart2 className="w-12 h-12 text-muted-foreground mx-auto" />
                <p className="text-muted-foreground">Insufficient numeric data detected for automated visualization.</p>
              </div>
            )}

            {!showVisualizer && (
              <div className="glass p-6 rounded-2xl space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <TableIcon className="w-5 h-5 text-primary" />
                  Results ({sortedResults.length} rows)
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={sortKey ?? ""}
                    onChange={(e) => setSortKey(e.target.value || null)}
                    className="px-3 py-2 rounded-lg bg-secondary/30 border border-border text-sm"
                  >
                    <option value="">No sort</option>
                    {results.length > 0 && Object.keys(results[0]).map((key) => (
                      <option key={key} value={key}>{key}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))}
                    className="px-3 py-2 rounded-lg border border-border bg-secondary/30 text-sm"
                  >
                    Sort: {sortDirection.toUpperCase()}
                  </button>
                  <select
                    value={String(pageSize)}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value))
                      setCurrentPage(1)
                    }}
                    className="px-3 py-2 rounded-lg bg-secondary/30 border border-border text-sm"
                  >
                    {[10, 25, 50].map((size) => (
                      <option key={size} value={size}>{size}/page</option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-secondary/40 hover:bg-secondary/80 transition-all text-sm font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </button>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-secondary/50 text-muted-foreground font-medium uppercase tracking-wider">
                      <tr>
                        {results.length > 0 && Object.keys(results[0]).map(key => (
                          <th key={key} className="px-4 py-3 border-b border-border">{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {paginatedResults.map((row, i) => (
                        <tr key={i} className="hover:bg-secondary/30 transition-colors">
                          {Object.values(row).map((val, j) => (
                            <td key={j} className="px-4 py-3">{val?.toString() || ""}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">Page {currentPage} of {totalPages}</p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage <= 1}
                      className="px-3 py-2 rounded-lg border border-border disabled:opacity-50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage >= totalPages}
                      className="px-3 py-2 rounded-lg border border-border disabled:opacity-50"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>

    {/* History Sidebar */}
      <aside className="lg:col-span-1 space-y-6">
        <div className="glass p-6 rounded-3xl h-full border-primary/5 bg-primary/2">
          <h3 className="text-lg font-bold flex items-center gap-2 mb-6 text-primary">
            <History className="w-5 h-5" />
            Query History
          </h3>
          <div className="space-y-4">
            {favorites.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Favorites</p>
                {favorites.slice(0, 5).map((fav, i) => (
                  <button
                    key={`${fav}-${i}`}
                    onClick={() => setSql(fav)}
                    className="w-full text-left glass p-2 rounded-xl border-border hover:border-amber-400/40 hover:bg-amber-500/5 transition-all"
                  >
                    <p className="text-xs font-mono line-clamp-2">{fav}</p>
                  </button>
                ))}
              </div>
            )}
            {!history ? (
              <div className="flex items-center gap-2 text-muted-foreground animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Syncing...</span>
              </div>
            ) : history.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">No query history yet for this database.</p>
            ) : (
              (history as HistoryItem[]).map((item) => (
                <button 
                  key={item._id}
                  onClick={() => {
                    setQuestion(item.question)
                    setSql(item.sql)
                  }}
                  className="w-full text-left glass p-3 rounded-xl border-border hover:border-primary/30 hover:bg-primary/5 transition-all group"
                >
                  <p className="text-sm font-medium line-clamp-1 group-hover:text-primary transition-colors">{item.question}</p>
                  <p className="text-[10px] text-muted-foreground mt-1 uppercase font-mono">{new Date(item.createdAt).toLocaleDateString()}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}
