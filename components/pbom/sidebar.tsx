"use client"

import { useState } from "react"
import { ChevronDown, Home, Settings, List, GitBranch, Image, Plug, Grid3X3, FileText, Cog, Workflow, Monitor, MoreHorizontal, FileEdit, FileCheck, AlertTriangle, Shield } from "lucide-react"
import { cn } from "@/lib/utils"
import { menuItems, type MenuItem } from "@/lib/pbom-types"

const iconMap: Record<string, React.ReactNode> = {
  home: <Home className="h-4 w-4" />,
  settings: <Settings className="h-4 w-4" />,
  'list-tree': <MoreHorizontal className="h-4 w-4" />,
  'git-branch': <GitBranch className="h-4 w-4" />,
  image: <Image className="h-4 w-4" />,
  plug: <Plug className="h-4 w-4" />,
  grid: <Grid3X3 className="h-4 w-4" />,
  'file-text': <FileText className="h-4 w-4" />,
  cog: <Cog className="h-4 w-4" />,
  workflow: <Workflow className="h-4 w-4" />,
  monitor: <Monitor className="h-4 w-4" />,
  list: <List className="h-4 w-4" />,
  hash: <span className="text-xs font-mono">#</span>,
  file: <FileText className="h-4 w-4" />,
  'file-edit': <FileEdit className="h-4 w-4" />,
  'file-check': <FileCheck className="h-4 w-4" />,
  'alert-triangle': <AlertTriangle className="h-4 w-4" />,
  shield: <Shield className="h-4 w-4" />,
}

interface SidebarItemProps {
  item: MenuItem
  depth?: number
  activeId?: string
  onSelect: (id: string) => void
}

function SidebarItem({ item, depth = 0, activeId, onSelect }: SidebarItemProps) {
  const [isOpen, setIsOpen] = useState(item.id === 'material-basic' || item.id === 'change-management' || item.id === 'bom-management' || item.id === 'material-cert-flow' || item.id === 'system-management')
  const hasChildren = item.children && item.children.length > 0
  const isActive = activeId === item.id

  return (
    <div>
      <button
        onClick={() => {
          if (hasChildren) {
            setIsOpen(!isOpen)
          } else {
            onSelect(item.id)
          }
        }}
        className={cn(
          "w-full flex items-center gap-2.5 py-2.5 text-[13px] transition-colors border-l-3 border-transparent",
          depth === 0 ? "px-4 hover:bg-[#f0f5fa]" : "pl-10 pr-4 hover:bg-[#f0f5fa]",
          isActive && "bg-[#e8f1fb] text-[#4a90d9] border-l-[#4a90d9]",
          !isActive && "text-[#333]"
        )}
      >
        <span className={cn("text-[#666]", isActive && "text-[#4a90d9]")}>{iconMap[item.icon] || <span className="w-4" />}</span>
        <span className="flex-1 text-left">{item.label}</span>
        {hasChildren && (
          <ChevronDown
            className={cn(
              "h-4 w-4 text-[#999] transition-transform",
              isOpen && "rotate-180"
            )}
          />
        )}
      </button>
      {hasChildren && isOpen && (
        <div>
          {item.children?.map((child) => (
            <SidebarItem
              key={child.id}
              item={child}
              depth={depth + 1}
              activeId={activeId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface SidebarProps {
  collapsed?: boolean
  activeMenu?: string
  onMenuSelect?: (id: string) => void
}

export function Sidebar({ collapsed = false, activeMenu, onMenuSelect }: SidebarProps) {
  const [internalActiveId, setInternalActiveId] = useState("material-list")
  
  const activeId = activeMenu ?? internalActiveId
  const handleSelect = (id: string) => {
    setInternalActiveId(id)
    onMenuSelect?.(id)
  }

  if (collapsed) {
    return null
  }

  return (
    <aside className="w-52 bg-white border-r border-[#e5e9ef] flex flex-col shrink-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        {menuItems.map((item) => (
          <SidebarItem
            key={item.id}
            item={item}
            activeId={activeId}
            onSelect={handleSelect}
          />
        ))}
      </div>
    </aside>
  )
}
