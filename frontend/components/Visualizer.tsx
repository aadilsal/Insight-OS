"use client"

import { useMemo, useState } from "react"
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  PieChart, 
  Pie, 
  Cell 
} from 'recharts'
import { cn } from "@/lib/utils"

interface VisualizerProps {
  data: Record<string, string | number | boolean | null>[]
  className?: string
}

const COLORS = ['#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1']

export function Visualizer({ data, className }: VisualizerProps) {
  const firstRow = data?.[0] ?? {}
  const keys = Object.keys(firstRow)
  const numericKeys = keys.filter((k) => typeof firstRow[k] === 'number')
  const stringKeys = keys.filter((k) => typeof firstRow[k] === 'string')

  const defaultLabelKey = stringKeys[0] || keys[0] || ''
  const defaultMetric = numericKeys[0]
  const [xAxisKey, setXAxisKey] = useState(defaultLabelKey)
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>(defaultMetric ? [defaultMetric] : [])

  const isTimeData = xAxisKey.toLowerCase().includes('date') || xAxisKey.toLowerCase().includes('month') || xAxisKey.toLowerCase().includes('year')
  const chartType = isTimeData ? 'area' : (data.length > 5 ? 'bar' : 'pie')

  const aggregationSuggestions = useMemo(() => {
    const suggestions: string[] = []
    if (numericKeys.length >= 2) {
      suggestions.push("Multiple numeric columns detected. Try multi-series comparison.")
    }
    if (isTimeData) {
      suggestions.push("Time dimension detected. Monthly SUM/AVG trends are recommended.")
    }
    if (stringKeys.length > 0 && numericKeys.length > 0) {
      suggestions.push(`Try aggregating by ${xAxisKey} with SUM(${numericKeys[0]}).`)
    }
    return suggestions
  }, [numericKeys, stringKeys, isTimeData, xAxisKey])

  if (!data || data.length === 0 || keys.length === 0 || numericKeys.length === 0 || !xAxisKey) return null

  const toggleMetric = (metric: string) => {
    setSelectedMetrics((prev) => {
      if (prev.includes(metric)) {
        return prev.filter((m) => m !== metric)
      }
      return [...prev, metric].slice(0, 4)
    })
  }

  const effectiveMetrics = selectedMetrics.length > 0 ? selectedMetrics : [numericKeys[0]]

  return (
    <div className={cn("w-full h-[400px] glass p-6 rounded-3xl", className)}>
      <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-6">Automated Insight Visualization</h3>
      <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-muted-foreground mb-1">X Axis</p>
          <select
            value={xAxisKey}
            onChange={(e) => setXAxisKey(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-secondary/40 border border-border text-sm"
          >
            {keys.map((key) => (
              <option key={key} value={key}>{key}</option>
            ))}
          </select>
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1">Metrics (multi-select)</p>
          <div className="flex flex-wrap gap-2">
            {numericKeys.map((metric) => (
              <button
                key={metric}
                onClick={() => toggleMetric(metric)}
                className={cn(
                  "px-2 py-1 rounded-full text-xs border transition-all",
                  effectiveMetrics.includes(metric)
                    ? "border-primary bg-primary/20 text-primary"
                    : "border-border bg-secondary/30 text-muted-foreground"
                )}
              >
                {metric}
              </button>
            ))}
          </div>
        </div>
      </div>
      {aggregationSuggestions.length > 0 && (
        <div className="mb-4 space-y-1">
          {aggregationSuggestions.map((suggestion) => (
            <p key={suggestion} className="text-xs text-blue-300">- {suggestion}</p>
          ))}
        </div>
      )}
      
      <ResponsiveContainer width="100%" height="80%">
        {chartType === 'area' ? (
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
            <XAxis 
              dataKey={xAxisKey} 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
            />
            <Tooltip 
              contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: '12px' }}
              itemStyle={{ color: '#a855f7' }}
            />
            {effectiveMetrics.map((metric, index) => (
              <Area
                key={metric}
                type="monotone"
                dataKey={metric}
                stroke={COLORS[index % COLORS.length]}
                fillOpacity={0.2}
                fill="url(#colorValue)"
                strokeWidth={3}
              />
            ))}
          </AreaChart>
        ) : chartType === 'bar' ? (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
            <XAxis 
              dataKey={xAxisKey} 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#a1a1aa', fontSize: 12 }}
            />
            <Tooltip 
              contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: '12px' }}
              cursor={{ fill: 'rgba(168, 85, 247, 0.1)' }}
            />
            {effectiveMetrics.map((metric, index) => (
              <Bar key={metric} dataKey={metric} fill={COLORS[index % COLORS.length]} radius={[6, 6, 0, 0]} />
            ))}
          </BarChart>
        ) : (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey={effectiveMetrics[0]}
              nameKey={xAxisKey}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="transparent" />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ background: '#09090b', border: '1px solid #27272a', borderRadius: '12px' }}
            />
          </PieChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}
