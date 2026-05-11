"use client"

import { useState } from "react"
import { X, Star, Settings, List, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { defaultTabs, type Tab } from "@/lib/pbom-types"

const tabIconMap: Record<string, React.ReactNode> = {
  list: <List className="h-3 w-3" />,
  star: <Star className="h-3 w-3" />,
  settings: <Settings className="h-3 w-3" />,
}

export function TabBar() {
  const [tabs, setTabs] = useState<Tab[]>(defaultTabs)
  const [activeTab, setActiveTab] = useState("material-list")

  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setTabs(tabs.filter((t) => t.id !== tabId))
    if (activeTab === tabId && tabs.length > 1) {
      const remainingTabs = tabs.filter((t) => t.id !== tabId)
      setActiveTab(remainingTabs[0]?.id || "")
    }
  }

  return (
    <div className="h-9 bg-[#f5f7fa] border-b border-[#e5e9ef] flex items-center justify-between px-1">
      <div className="flex items-center overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1 text-xs rounded-sm transition-colors whitespace-nowrap mx-0.5",
              activeTab === tab.id
                ? "bg-[#4a90d9] text-white"
                : "text-[#666] hover:bg-[#e8ecf0]"
            )}
          >
            {tab.icon && <span className={activeTab === tab.id ? "text-white/80" : "text-[#999]"}>{tabIconMap[tab.icon]}</span>}
            <span>{tab.label}</span>
            {tab.closable && (
              <X
                className="h-3 w-3 ml-1 opacity-60 hover:opacity-100"
                onClick={(e) => handleCloseTab(tab.id, e)}
              />
            )}
          </button>
        ))}
      </div>
      <button className="p-1 hover:bg-[#e8ecf0] rounded mr-1">
        <ChevronDown className="h-3.5 w-3.5 text-[#666]" />
      </button>
    </div>
  )
}
