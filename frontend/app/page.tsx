import Link from "next/link"
import { 
  Upload, 
  LineChart, 
  BaggageClaim, 
  Database,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Zap
} from "lucide-react"

export default function Home() {
  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-wider">
          <Zap className="w-3 h-3" />
          Powered by Llama 3 & SQLCoder
        </div>
        <h1 className="text-5xl font-extrabold tracking-tight lg:text-6xl">
          Your AI‑Powered <br />
          <span className="text-primary">Data Analyst Interface</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl leading-relaxed">
          Connect your database or upload SQL dumps to generate insights, 
          create visual reports, and activate <strong>AI CFO Mode</strong> for executive-level analysis.
        </p>
        <div className="flex gap-4 pt-4">
          <Link 
            href="/upload"
            className="px-8 py-3 bg-primary text-white rounded-xl font-bold hover:opacity-90 transition-all flex items-center gap-2 group"
          >
            Get Started
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link 
            href="/query"
            className="px-8 py-3 glass rounded-xl font-bold hover:bg-secondary transition-all"
          >
            Explore Demo
          </Link>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass p-8 rounded-3xl space-y-4 hover:border-primary/50 transition-all group">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
            <Upload className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold">SQL Parsing</h3>
          <p className="text-muted-foreground text-sm">
            Automatically extract schema and relationships from any SQL dump file.
          </p>
        </div>

        <div className="glass p-8 rounded-3xl space-y-4 hover:border-primary/50 transition-all group">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
            <LineChart className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold">NL → SQL</h3>
          <p className="text-muted-foreground text-sm">
            Ask questions in plain English. Our specialized AI handles the query generation.
          </p>
        </div>

        <div className="glass p-8 rounded-3xl space-y-4 border-primary/30 bg-primary/5 hover:border-primary/80 transition-all group">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
            <BaggageClaim className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold">AI CFO Mode</h3>
          <p className="text-muted-foreground text-sm">
            Automatic financial detection and executive-level CFO reporting.
          </p>
        </div>
      </section>

      {/* Status / Quick Stats */}
      <section className="glass rounded-3xl p-8 flex flex-col md:flex-row gap-8 items-center justify-between border-primary/20 bg-primary/2">
        <div className="flex gap-8">
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs uppercase font-bold tracking-widest">Safety Tier</p>
            <div className="flex items-center gap-2 text-green-500 font-bold">
              <ShieldCheck className="w-4 h-4" />
              SQL Sandbox Active
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs uppercase font-bold tracking-widest">Model</p>
            <div className="flex items-center gap-2 font-bold">
              <Database className="w-4 h-4 text-primary" />
              Custom SQLCoder
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm font-medium bg-secondary/50 px-4 py-2 rounded-full border border-border">
          <TrendingUp className="w-4 h-4 text-primary" />
          Ready to analyze your company data
        </div>
      </section>
    </div>
  )
}
