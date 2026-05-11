"use client"

import { useState } from "react"
import { Search, ChevronDown, ChevronUp, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { SuperBOMFilter, SuperBOMStatus } from "@/lib/super-bom-types"

interface SearchBarProps {
  onSearch: (filter: SuperBOMFilter) => void
}

const defaultFilter: SuperBOMFilter = {
  keyword: "",
  parentMaterialCode: "",
  status: "all",
  version: "",
  responsible: "",
  department: "",
  dateFrom: "",
  dateTo: "",
}

export function SuperBOMSearchBar({ onSearch }: SearchBarProps) {
  const [filter, setFilter] = useState<SuperBOMFilter>(defaultFilter)
  const [expanded, setExpanded] = useState(false)

  const update = (key: keyof SuperBOMFilter, value: string) => {
    const next = { ...filter, [key]: value }
    setFilter(next)
    onSearch(next)
  }

  const reset = () => {
    setFilter(defaultFilter)
    onSearch(defaultFilter)
  }

  return (
    <div className="bg-white border-b border-[#e5e9ef] px-4 py-2.5">
      {/* 主搜索行 */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#999]" />
            <Input
              placeholder="产品名称 / 编码 / 负责人"
              value={filter.keyword}
              onChange={e => update("keyword", e.target.value)}
              className="pl-8 h-8 text-xs border-[#dce0e8] focus-visible:ring-1 focus-visible:ring-[#4a90d9]"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666] whitespace-nowrap">审批状态</span>
          <Select value={filter.status} onValueChange={v => update("status", v)}>
            <SelectTrigger className="h-8 w-32 text-xs border-[#dce0e8]">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              <SelectItem value="创建中">创建中</SelectItem>
              <SelectItem value="已发布">已发布</SelectItem>
              <SelectItem value="已禁用">已禁用</SelectItem>
              <SelectItem value="已废弃">已废弃</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666] whitespace-nowrap">版本</span>
          <Input
            placeholder="如 V1.0"
            value={filter.version}
            onChange={e => update("version", e.target.value)}
            className="h-8 w-24 text-xs border-[#dce0e8] focus-visible:ring-1 focus-visible:ring-[#4a90d9]"
          />
        </div>

        <Button
          size="sm"
          className="h-8 px-4 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
          onClick={() => onSearch(filter)}
        >
          <Search className="h-3.5 w-3.5 mr-1" />
          查询
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-3 text-xs border-[#dce0e8]"
          onClick={reset}
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          重置
        </Button>
        <button
          className="flex items-center gap-1 text-xs text-[#4a90d9] hover:text-[#3a7bc8]"
          onClick={() => setExpanded(!expanded)}
        >
          高级查询
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* 展开的高级查询 */}
      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-[#f0f0f0] grid grid-cols-4 gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666] whitespace-nowrap">配置类编码</span>
            <Input
              placeholder="父项物料编码"
              value={filter.parentMaterialCode}
              onChange={e => update("parentMaterialCode", e.target.value)}
              className="h-8 text-xs border-[#dce0e8] focus-visible:ring-1 focus-visible:ring-[#4a90d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666] whitespace-nowrap">负责人</span>
            <Input
              placeholder="负责人姓名"
              value={filter.responsible}
              onChange={e => update("responsible", e.target.value)}
              className="h-8 text-xs border-[#dce0e8] focus-visible:ring-1 focus-visible:ring-[#4a90d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666] whitespace-nowrap">部门</span>
            <Input
              placeholder="所属部门"
              value={filter.department}
              onChange={e => update("department", e.target.value)}
              className="h-8 text-xs border-[#dce0e8] focus-visible:ring-1 focus-visible:ring-[#4a90d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666] whitespace-nowrap">创建日期</span>
            <Input
              type="date"
              value={filter.dateFrom}
              onChange={e => update("dateFrom", e.target.value)}
              className="h-8 text-xs border-[#dce0e8] focus-visible:ring-1 focus-visible:ring-[#4a90d9]"
            />
            <span className="text-xs text-[#999]">至</span>
            <Input
              type="date"
              value={filter.dateTo}
              onChange={e => update("dateTo", e.target.value)}
              className="h-8 text-xs border-[#dce0e8] focus-visible:ring-1 focus-visible:ring-[#4a90d9]"
            />
          </div>
        </div>
      )}
    </div>
  )
}
