"use client"

import { useState } from "react"
import { Search, RotateCcw, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { type EBOMStatus } from "@/lib/ebom-types"

interface EBOMSearchBarProps {
  onSearch: (filters: {
    materialCode: string
    materialName: string
    bomStatus: EBOMStatus | 'all'
  }) => void
}

export function EBOMSearchBar({ onSearch }: EBOMSearchBarProps) {
  const [materialCode, setMaterialCode] = useState("")
  const [materialName, setMaterialName] = useState("")
  const [bomStatus, setBomStatus] = useState<EBOMStatus | 'all'>('all')
  const [expanded, setExpanded] = useState(false)

  const handleSearch = () => {
    onSearch({
      materialCode,
      materialName,
      bomStatus,
    })
  }

  const handleReset = () => {
    setMaterialCode("")
    setMaterialName("")
    setBomStatus('all')
    onSearch({
      materialCode: "",
      materialName: "",
      bomStatus: 'all',
    })
  }

  return (
    <div className="bg-white border-b border-[#e5e9ef] px-4 py-3">
      <div className="flex items-center gap-6 flex-wrap">
        {/* 物料编码 */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-[#333] whitespace-nowrap">物料编码:</span>
          <Input
            placeholder=""
            value={materialCode}
            onChange={(e) => setMaterialCode(e.target.value)}
            className="w-44 h-8 text-sm bg-white border-[#d9d9d9]"
          />
        </div>

        {/* 物料描述 */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-[#333] whitespace-nowrap">物料描述:</span>
          <Input
            placeholder=""
            value={materialName}
            onChange={(e) => setMaterialName(e.target.value)}
            className="w-52 h-8 text-sm bg-white border-[#d9d9d9]"
          />
        </div>

        {/* BOM状态 */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-[#333] whitespace-nowrap">BOM状态:</span>
          <Select value={bomStatus} onValueChange={(v) => setBomStatus(v as EBOMStatus | 'all')}>
            <SelectTrigger className="w-28 h-8 text-sm bg-white border-[#d9d9d9]">
              <SelectValue placeholder="请选择" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">请选择</SelectItem>
              <SelectItem value="created">创建</SelectItem>
              <SelectItem value="pending">待审</SelectItem>
              <SelectItem value="rejected">驳回</SelectItem>
              <SelectItem value="released">发布</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center gap-2 ml-auto">
          <Button 
            size="sm" 
            className="h-8 px-4 bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
            onClick={handleSearch}
          >
            <Search className="h-4 w-4 mr-1" />
            查询
          </Button>
          <Button 
            size="sm" 
            variant="outline"
            className="h-8 px-4 border-[#d9d9d9] text-[#666] hover:bg-[#f5f5f5]"
            onClick={handleReset}
          >
            <RotateCcw className="h-4 w-4 mr-1" />
            重置
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-8 px-2 text-[#4a90d9]"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? '收起' : '展开'}
            {expanded ? <ChevronUp className="h-4 w-4 ml-1" /> : <ChevronDown className="h-4 w-4 ml-1" />}
          </Button>
        </div>
      </div>

      {/* 展开的高级筛选 */}
      {expanded && (
        <div className="flex items-center gap-6 mt-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#333] whitespace-nowrap">规格型号:</span>
            <Input
              placeholder=""
              className="w-44 h-8 text-sm bg-white border-[#d9d9d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#333] whitespace-nowrap">品牌:</span>
            <Input
              placeholder=""
              className="w-36 h-8 text-sm bg-white border-[#d9d9d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#333] whitespace-nowrap">材质:</span>
            <Input
              placeholder=""
              className="w-36 h-8 text-sm bg-white border-[#d9d9d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-[#333] whitespace-nowrap">检出状态:</span>
            <Select defaultValue="all">
              <SelectTrigger className="w-28 h-8 text-sm bg-white border-[#d9d9d9]">
                <SelectValue placeholder="请选择" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="checked-in">检入</SelectItem>
                <SelectItem value="checked-out">检出</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  )
}
