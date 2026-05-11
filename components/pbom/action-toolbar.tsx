"use client"

import { Plus, Trash2, Grid3X3, Maximize2, RefreshCw, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function ActionToolbar() {
  return (
    <div className="bg-white border-b border-[#e5e9ef] px-4 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Button className="h-7 gap-1 text-xs bg-[#4a90d9] hover:bg-[#3a7fc8] px-2.5 rounded-sm">
          <Plus className="h-3.5 w-3.5" />
          <span>新增</span>
        </Button>
        
        <Button className="h-7 gap-1 text-xs bg-[#f56c6c] hover:bg-[#e45c5c] text-white px-2.5 rounded-sm">
          <Trash2 className="h-3.5 w-3.5" />
          <span>删除</span>
        </Button>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-7 gap-1 text-xs border-[#d9d9d9] text-[#666] px-2.5 rounded-sm">
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>业务操作</span>
              <ChevronDown className="h-3 w-3 ml-0.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem className="text-xs">批量导入</DropdownMenuItem>
            <DropdownMenuItem className="text-xs">批量导出</DropdownMenuItem>
            <DropdownMenuItem className="text-xs">批量打印</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7 text-[#666] hover:bg-[#f0f0f0]">
          <Maximize2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-[#666] hover:bg-[#f0f0f0]">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
