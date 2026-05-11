"use client"

import { useState } from "react"
import { ChevronRight, Folder, FolderOpen } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ProductCategory } from "@/lib/super-bom-types"
import { PRODUCT_CATEGORIES } from "@/lib/super-bom-store"

interface CategoryNodeProps {
  node: ProductCategory
  selectedId: string
  onSelect: (id: string) => void
  depth?: number
}

function CategoryNode({ node, selectedId, onSelect, depth = 0 }: CategoryNodeProps) {
  const hasChildren = node.children && node.children.length > 0
  const isSelected = selectedId === node.id
  const [expanded, setExpanded] = useState(depth === 0)

  return (
    <div>
      <div
        onClick={() => {
          if (hasChildren) setExpanded(e => !e)
          onSelect(isSelected ? "" : node.id)
        }}
        style={{ paddingLeft: depth * 16 + 8 }}
        className={cn(
          "flex items-center gap-1.5 h-8 pr-3 cursor-pointer rounded-sm mx-1 text-xs transition-colors select-none",
          isSelected
            ? "bg-[#e8f1fb] text-[#1677ff] font-medium"
            : "text-[#333] hover:bg-[#f5f5f5]"
        )}
      >
        {hasChildren ? (
          <ChevronRight className={cn("h-3.5 w-3.5 shrink-0 text-[#999] transition-transform", expanded && "rotate-90")} />
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        {hasChildren
          ? expanded
            ? <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#fa8c16]" />
            : <Folder className="h-3.5 w-3.5 shrink-0 text-[#fa8c16]" />
          : <span className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[#d9d9d9] bg-white inline-block" />
        }
        <span className="truncate">{node.name}</span>
      </div>
      {hasChildren && expanded && (
        <div>
          {node.children!.map(child => (
            <CategoryNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface CategorySidebarProps {
  selectedCategoryId: string
  onSelectCategory: (id: string) => void
}

export function CategorySidebar({ selectedCategoryId, onSelectCategory }: CategorySidebarProps) {
  return (
    <div className="w-48 shrink-0 border-r border-[#e5e9ef] bg-[#fafafa] flex flex-col overflow-hidden">
      {/* 标题 */}
      <div className="px-3 py-2.5 border-b border-[#e5e9ef] shrink-0">
        <span className="text-xs font-medium text-[#333]">产品分类</span>
      </div>

      {/* 全部 */}
      <div
        onClick={() => onSelectCategory("")}
        className={cn(
          "flex items-center gap-1.5 h-8 px-3 mx-1 mt-1 cursor-pointer rounded-sm text-xs transition-colors",
          selectedCategoryId === ""
            ? "bg-[#e8f1fb] text-[#1677ff] font-medium"
            : "text-[#333] hover:bg-[#f5f5f5]"
        )}
      >
        <span className="w-3.5 shrink-0" />
        <span>全部</span>
      </div>

      {/* 分类树 */}
      <div className="flex-1 overflow-y-auto py-1">
        {PRODUCT_CATEGORIES.map(cat => (
          <CategoryNode
            key={cat.id}
            node={cat}
            selectedId={selectedCategoryId}
            onSelect={onSelectCategory}
          />
        ))}
      </div>
    </div>
  )
}
