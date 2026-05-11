"use client"

import { useState } from "react"
import { Search, RotateCcw, ChevronDown, ChevronUp } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { type ChangeType, typeMap } from "@/lib/change-types"

interface ChangeSearchBarProps {
  onSearch: (query: string) => void
  onTypeFilter?: (type: ChangeType | 'all') => void
  filterType?: ChangeType | 'all'
}

export function ChangeSearchBar({ onSearch, onTypeFilter, filterType = 'all' }: ChangeSearchBarProps) {
  const [searchValue, setSearchValue] = useState("")
  const [expanded, setExpanded] = useState(false)
  const [selectedType, setSelectedType] = useState<ChangeType | 'all'>(filterType)

  const handleTypeChange = (type: string) => {
    const newType = type as ChangeType | 'all'
    setSelectedType(newType)
    onTypeFilter?.(newType)
  }

  const handleSearch = () => {
    onSearch(searchValue)
  }

  const handleReset = () => {
    setSearchValue("")
    onSearch("")
  }

  // 根据过滤类型显示标题
  const getTitle = () => {
    if (filterType === 'all') return '变更单列表'
    return `${typeMap[filterType].fullName}列表`
  }

  return (
    <div className="bg-white border-b border-[#e5e9ef] px-4 py-3">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium text-[#333]">{getTitle()}</h2>
          {filterType !== 'all' && (
            <span 
              className="px-1.5 py-0.5 rounded text-[10px] font-medium"
              style={{ 
                color: typeMap[filterType].color, 
                backgroundColor: `${typeMap[filterType].color}15` 
              }}
            >
              {typeMap[filterType].label}
            </span>
          )}
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-[#4a90d9] hover:text-[#357abd]"
        >
          {expanded ? '收起' : '展开'}筛选
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>
      
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Input
            placeholder="变更单号/标题"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="w-44 h-8 text-xs bg-white border-[#d9d9d9] focus:border-[#4a90d9]"
          />
        </div>

        <div className="flex items-center gap-2">
            <span className="text-xs text-[#666]">变更类型</span>
            <Select value={selectedType} onValueChange={handleTypeChange}>
              <SelectTrigger className="w-28 h-8 text-xs bg-white border-[#d9d9d9]">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="ECR">ECR (变更请求)</SelectItem>
                <SelectItem value="ECN">ECN (变更通知)</SelectItem>
                <SelectItem value="ECO">ECO (变更单)</SelectItem>
                <SelectItem value="DCN">DCN (设计变更)</SelectItem>
              </SelectContent>
            </Select>
          </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666]">状态</span>
          <Select defaultValue="all">
            <SelectTrigger className="w-28 h-8 text-xs bg-white border-[#d9d9d9]">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部</SelectItem>
              <SelectItem value="draft">草稿</SelectItem>
              <SelectItem value="pending">待提交</SelectItem>
              <SelectItem value="reviewing">审核中</SelectItem>
              <SelectItem value="approved">已批准</SelectItem>
              <SelectItem value="rejected">已驳回</SelectItem>
              <SelectItem value="implemented">已实施</SelectItem>
              <SelectItem value="closed">已关闭</SelectItem>
            </SelectContent>
          </Select>
        </div>



        <div className="flex items-center gap-2">
          <Button 
            onClick={handleSearch}
            className="h-8 px-4 bg-[#4a90d9] hover:bg-[#357abd] text-white text-xs"
          >
            <Search className="h-3.5 w-3.5 mr-1" />
            查询
          </Button>
          <Button 
            onClick={handleReset}
            variant="outline" 
            className="h-8 px-4 text-xs border-[#d9d9d9] text-[#666] hover:text-[#333]"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            重置
          </Button>
        </div>
      </div>

      {expanded && (
        <div className="flex items-center gap-3 flex-wrap mt-3 pt-3 border-t border-[#e5e9ef]">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666]">申请人</span>
            <Input
              placeholder="请输入"
              className="w-32 h-8 text-xs bg-white border-[#d9d9d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666]">申请部门</span>
            <Select defaultValue="all">
              <SelectTrigger className="w-28 h-8 text-xs bg-white border-[#d9d9d9]">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="rd">研发部</SelectItem>
                <SelectItem value="struct">结构部</SelectItem>
                <SelectItem value="process">工艺部</SelectItem>
                <SelectItem value="design">设计部</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666]">变更分类</span>
            <Select defaultValue="all">
              <SelectTrigger className="w-28 h-8 text-xs bg-white border-[#d9d9d9]">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="design">设计变更</SelectItem>
                <SelectItem value="process">工艺变更</SelectItem>
                <SelectItem value="material">材料变更</SelectItem>
                <SelectItem value="quality">质量改进</SelectItem>
                <SelectItem value="cost">成本优化</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666]">创建日期</span>
            <Input
              type="date"
              className="w-32 h-8 text-xs bg-white border-[#d9d9d9]"
            />
            <span className="text-xs text-[#666]">至</span>
            <Input
              type="date"
              className="w-32 h-8 text-xs bg-white border-[#d9d9d9]"
            />
          </div>
        </div>
      )}
    </div>
  )
}
