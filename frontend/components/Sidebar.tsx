"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  Database, 
  Upload, 
  LayoutDashboard, 
  LineChart, 
  BaggageClaim, 
  Menu,
  ChevronLeft,
  Settings,
  HelpCircle
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { clearAuth, getAuthUser, type AuthUser } from "@/lib/auth"

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/" },
  { name: "SQL Upload", icon: Upload, href: "/upload" },
  { name: "AI Query", icon: LineChart, href: "/query" },
  { name: "AI CFO Mode", icon: BaggageClaim, href: "/cfo" },
  { name: "Data Warehouse", icon: Database, href: "/warehouse" },
]

export function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const user: AuthUser | null = getAuthUser()

  if (pathname === "/signin") {
    return null
  }

  return (
    <div className={cn(
      "h-screen sidebar-border glass flex flex-col transition-all duration-300 ease-in-out sticky top-0",
      collapsed ? "w-20" : "w-[280px]"
    )}>
      <div className="p-6 flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Database className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-xl tracking-tight">InsightOS</span>
          </div>
        )}
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-md hover:bg-secondary transition-colors"
        >
          {collapsed ? <Menu className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-2">
        {menuItems.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon
          
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg transition-all group",
                isActive 
                  ? "bg-primary text-white" 
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                collapsed && "justify-center"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive ? "text-white" : "group-hover:text-foreground")} />
              {!collapsed && <span className="font-medium">{item.name}</span>}
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-border">
        {!collapsed && user && (
          <div className="mb-3 px-3 py-2 rounded-lg bg-secondary/40 border border-border">
            <p className="text-xs font-semibold truncate">{user.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
          </div>
        )}
        <div className="space-y-1">
          <Link href="/settings" className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all group",
            collapsed && "justify-center"
          )}>
            <Settings className="w-5 h-5 group-hover:text-foreground" />
            {!collapsed && <span className="font-medium text-sm">Settings</span>}
          </Link>
          <Link href="/support" className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all group",
            collapsed && "justify-center"
          )}>
            <HelpCircle className="w-5 h-5 group-hover:text-foreground" />
            {!collapsed && <span className="font-medium text-sm">Support</span>}
          </Link>
          <button
            onClick={() => {
              clearAuth()
              window.location.href = "/signin"
            }}
            className={cn(
              "w-full text-left flex items-center gap-3 px-3 py-2 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all group",
              collapsed && "justify-center"
            )}
          >
            <ChevronLeft className="w-5 h-5 rotate-180 group-hover:text-foreground" />
            {!collapsed && <span className="font-medium text-sm">Sign Out</span>}
          </button>
        </div>
      </div>
    </div>
  )
}
