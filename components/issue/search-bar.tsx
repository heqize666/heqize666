"use client"

import { useState } from "react"
import { Search, RotateCcw, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  type IssueStatus,
  type IssueSource,
  type IssueMajorCategory,
  issueStatusMap,
  issueSourceMap,
  issueMajorCategoryMap,
} from "@/lib/issue-types"

export interface IssueSearchFilters {
  keyword: string
  status: IssueStatus | 'all'
  source: IssueSource | 'all'
  majorCategory: IssueMajorCategory | 'all'
  projectNo: string
  projectBase: string
}

interface IssueSearchBarProps {
  onSearch: (filters: IssueSearchFilters) => void
}

export function IssueSearchBar({ onSearch }: IssueSearchBarProps) {
  const [keyword, setKeyword] = useState("")
  const [status, setStatus] = useState<IssueStatus | 'all'>('all')
  const [source, setSource] = useState<IssueSource | 'all'>('all')
  const [majorCategory, setMajorCategory] = useState<IssueMajorCategory | 'all'>('all')
  const [projectNo, setProjectNo] = useState("")
  const [projectBase, setProjectBase] = useState("")
  const [expanded, setExpanded] = useState(false)

  const buildFilters = (): IssueSearchFilters => ({
    keyword, status, source, majorCategory, projectNo, projectBase,
  })

  const handleSearch = () => onSearch(buildFilters())

  const handleReset = () => {
    setKeyword(""); setStatus('all'); setSource('all')
    setMajorCategory('all'); setProjectNo(""); setProjectBase("")
    onSearch({ keyword: "", status: 'all', source: 'all', majorCategory: 'all', projectNo: "", projectBase: "" })
  }

  return (
    <div className="bg-white border-b border-[#e8e8e8] px-4 py-3">
      {/* 第一行 */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666] whitespace-nowrap">整改单号/描述</span>
          <Input
            value={keyword}
            onChange={e => setKeyword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="输入关键字"
            className="w-44 h-8 text-xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666] whitespace-nowrap">问题状态</span>
          <Select value={status} onValueChange={v => setStatus(v as IssueStatus | 'all')}>
            <SelectTrigger className="w-32 h-8 text-xs">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">全部</SelectItem>
              {Object.entries(issueStatusMap).map(([key, val]) => (
                <SelectItem key={key} value={key} className="text-xs">{val.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#666] whitespace-nowrap">问题来源</span>
          <Select value={source} onValueChange={v => setSource(v as IssueSource | 'all')}>
            <SelectTrigger className="w-28 h-8 text-xs">
              <SelectValue placeholder="全部" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">全部</SelectItem>
              {Object.entries(issueSourceMap).map(([key, val]) => (
                <SelectItem key={key} value={key} className="text-xs">{val.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs text-[#1890ff]"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? '收起' : '更多'}
            {expanded ? <ChevronUp className="ml-1 h-3 w-3" /> : <ChevronDown className="ml-1 h-3 w-3" />}
          </Button>
          <Button size="sm" className="h-8 text-xs bg-[#1890ff] hover:bg-[#096dd9]" onClick={handleSearch}>
            <Search className="h-3 w-3 mr-1" />
            查询
          </Button>
          <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleReset}>
            <RotateCcw className="h-3 w-3 mr-1" />
            重置
          </Button>
        </div>
      </div>

      {/* 展开行 */}
      {expanded && (
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-[#f0f0f0] flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666] whitespace-nowrap">问题大类</span>
            <Select value={majorCategory} onValueChange={v => setMajorCategory(v as IssueMajorCategory | 'all')}>
              <SelectTrigger className="w-36 h-8 text-xs">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">全部</SelectItem>
                {Object.entries(issueMajorCategoryMap).map(([key, val]) => (
                  <SelectItem key={key} value={key} className="text-xs">{val}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666] whitespace-nowrap">项目号</span>
            <Input
              value={projectNo}
              onChange={e => setProjectNo(e.target.value)}
              placeholder="输入项目号"
              className="w-36 h-8 text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666] whitespace-nowrap">项目基地</span>
            <Input
              value={projectBase}
              onChange={e => setProjectBase(e.target.value)}
              placeholder="输入项目基地"
              className="w-36 h-8 text-xs"
            />
          </div>
        </div>
      )}
    </div>
  )
}
