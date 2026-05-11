"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import type { SuperBOMRecord, SuperBOMStatus } from "@/lib/super-bom-types"

const STATUS_STYLE: Record<SuperBOMStatus, string> = {
  创建中: "bg-[#f5f5f5] text-[#666] border-[#d9d9d9]",
  已发布: "bg-[#f6ffed] text-[#389e0d] border-[#b7eb8f]",
  已禁用: "bg-[#fff7e6] text-[#d46b08] border-[#ffd591]",
  已废弃: "bg-[#fff0f0] text-[#cf1322] border-[#ffa39e]",
}

const SYNC_STYLE: Record<string, string> = {
  已同步: "text-green-600",
  同步失败: "text-red-500",
  同步中: "text-orange-500",
  未同步: "text-[#999]",
}

interface DataTableProps {
  data: SuperBOMRecord[]
  selectedIds: string[]
  onSelectChange: (ids: string[]) => void
  onRowClick: (record: SuperBOMRecord) => void
}

export function SuperBOMDataTable({ data, selectedIds, onSelectChange, onRowClick }: DataTableProps) {
  const allSelected = data.length > 0 && data.every(r => selectedIds.includes(r.id))

  const toggleAll = () => {
    if (allSelected) onSelectChange([])
    else onSelectChange(data.map(r => r.id))
  }

  const toggleRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (selectedIds.includes(id)) onSelectChange(selectedIds.filter(x => x !== id))
    else onSelectChange([...selectedIds, id])
  }

  const cols = [
    { key: "check", label: "", width: "w-10" },
    { key: "bomCode", label: "BOM编码", width: "w-40" },
    { key: "productName", label: "模板名称", width: "w-48" },
    { key: "categoryName", label: "产品分类", width: "w-24" },
    { key: "parentMaterialCode", label: "顶级节点编码", width: "w-36" },
    { key: "currentVersion", label: "版本", width: "w-20" },
    { key: "status", label: "状态", width: "w-24" },
    { key: "responsible", label: "负责人", width: "w-20" },
    { key: "createdAt", label: "创建时间", width: "w-24" },
    { key: "updatedAt", label: "更新时间", width: "w-24" },
  ]

  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full text-xs border-collapse min-w-[900px]">
        <thead className="sticky top-0 z-10">
          <tr className="bg-[#f5f7fa] border-b border-[#e5e9ef]">
            <th className="w-10 px-3 py-2.5 text-left">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="h-3.5 w-3.5 accent-[#4a90d9]"
              />
            </th>
            {cols.slice(1).map(c => (
              <th key={c.key} className={cn("px-3 py-2.5 text-left font-medium text-[#555] whitespace-nowrap", c.width)}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={cols.length} className="text-center py-16 text-[#aaa]">
                暂无数据
              </td>
            </tr>
          )}
          {data.map((record, idx) => {
            const selected = selectedIds.includes(record.id)
            return (
              <tr
                key={record.id}
                onClick={() => onRowClick(record)}
                className={cn(
                  "border-b border-[#f0f0f0] cursor-pointer transition-colors",
                  idx % 2 === 0 ? "bg-white" : "bg-[#fafafa]",
                  selected ? "bg-[#e8f1fb]" : "hover:bg-[#f5f9ff]"
                )}
              >
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => {}}
                    onClick={e => toggleRow(record.id, e)}
                    className="h-3.5 w-3.5 accent-[#4a90d9]"
                  />
                </td>
                <td className="px-3 py-2.5 font-mono text-[#1677ff] whitespace-nowrap">
                  {record.bomCode}
                </td>
                <td className="px-3 py-2.5 max-w-[190px] truncate font-medium text-[#222]" title={record.productName}>
                  {record.productName}
                </td>
                <td className="px-3 py-2.5 text-[#555] whitespace-nowrap">
                  {record.categoryName || "—"}
                </td>
                <td className="px-3 py-2.5 font-mono text-[#555] whitespace-nowrap text-[11px]">
                  {record.parentMaterialCode}
                </td>
                <td className="px-3 py-2.5 text-center">
                  <span className="font-medium text-[#1677ff]">{record.currentVersion}</span>
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span className={cn(
                    "inline-block whitespace-nowrap px-2 py-0.5 rounded border text-[10px] font-medium",
                    STATUS_STYLE[record.status]
                  )}>
                    {record.status}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-[#555]">{record.responsible}</td>
                <td className="px-3 py-2.5 text-[#888] whitespace-nowrap">{record.createdAt}</td>
                <td className="px-3 py-2.5 text-[#888] whitespace-nowrap">{record.updatedAt}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
