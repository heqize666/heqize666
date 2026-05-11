"use client"

import { Search, RotateCcw, Plus, Grid3X3 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface SearchBarProps {
  onSearch: (query: string) => void
}

export function SearchBar({ onSearch }: SearchBarProps) {
  return (
    <div className="bg-white border-b border-[#e5e9ef] px-4 py-3">
      <h2 className="text-sm font-medium text-[#333] mb-3">物料申请记录</h2>
      
      <div className="flex items-center gap-2 flex-wrap">
        <Input
          type="text"
          placeholder="请输入查询数据"
          className="w-40 h-8 text-xs border-[#d9d9d9] bg-white"
          onChange={(e) => onSearch(e.target.value)}
        />
        
        <Select defaultValue="description">
          <SelectTrigger className="w-28 h-8 text-xs border-[#d9d9d9]">
            <SelectValue placeholder="物料描述" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="description" className="text-xs">物料描述</SelectItem>
            <SelectItem value="code" className="text-xs">物料编码</SelectItem>
            <SelectItem value="name" className="text-xs">物料名称</SelectItem>
          </SelectContent>
        </Select>
        
        <span className="text-xs text-[#666]">包含</span>
        
        <Input
          type="text"
          placeholder="请输入查询数据"
          className="w-40 h-8 text-xs border-[#d9d9d9] bg-white"
        />
        
        <div className="flex items-center gap-1.5 ml-auto">
          <Button variant="ghost" size="icon" className="h-8 w-8 text-[#666] hover:bg-[#f0f0f0]">
            <Plus className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 text-[#666] hover:bg-[#f0f0f0]">
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <Button className="h-8 gap-1 text-xs bg-[#4a90d9] hover:bg-[#3a7fc8] px-3">
            <Search className="h-3.5 w-3.5" />
            <span>查询</span>
          </Button>
          <Button variant="outline" className="h-8 gap-1 text-xs border-[#d9d9d9] text-[#666] hover:bg-[#f5f5f5] px-3">
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重置</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
