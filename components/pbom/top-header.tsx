"use client"

import { Search, RefreshCw, Maximize, Bell, Menu } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

interface TopHeaderProps {
  onToggleSidebar: () => void
}

export function TopHeader({ onToggleSidebar }: TopHeaderProps) {
  return (
    <header className="h-11 bg-[#4a90d9] text-white flex items-center justify-between px-3 shrink-0">
      <div className="flex items-center gap-3">
        <Button 
          variant="ghost" 
          size="icon" 
          className="text-white hover:bg-white/10 h-7 w-7"
          onClick={onToggleSidebar}
        >
          <Menu className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-1.5">
          <span className="text-lg font-bold tracking-tight text-[#ff6b35]">ADS</span>
          <span className="text-[10px] text-white/70">HT-OIDS</span>
        </div>
        <nav className="flex items-center text-xs ml-3">
          <span className="text-white/60">/</span>
          <span className="mx-1.5 text-white/80">物料基础管理</span>
          <span className="text-white/60">/</span>
          <span className="mx-1.5 text-white">物料列表</span>
        </nav>
      </div>
      
      <div className="flex items-center gap-2">
        <div className="relative">
          <Input
            type="text"
            placeholder="请输入查询内容..."
            className="w-44 h-7 bg-[#5a9be0] border-0 text-white placeholder:text-white/50 text-xs rounded pr-7"
          />
          <Search className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/60" />
        </div>
        
        <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 h-7 gap-1 px-2">
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="text-xs">刷新</span>
        </Button>
        
        <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 h-7 gap-1 px-2">
          <Maximize className="h-3.5 w-3.5" />
          <span className="text-xs">全屏</span>
        </Button>
        
        <div className="relative">
          <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 h-7 gap-1 px-2">
            <Bell className="h-3.5 w-3.5" />
            <span className="text-xs">通知</span>
          </Button>
          <span className="absolute -top-1 right-0 bg-red-500 text-white text-[10px] rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
            21
          </span>
        </div>
        
        <div className="flex items-center gap-1.5 ml-1 pl-2 border-l border-white/20">
          <div className="h-6 w-6 rounded-full bg-white/20 flex items-center justify-center text-xs">
            A
          </div>
          <span className="text-xs">admin[admin]</span>
        </div>
      </div>
    </header>
  )
}
