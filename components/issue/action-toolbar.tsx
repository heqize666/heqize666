"use client"

import { GitBranch, CheckCircle, XCircle, Maximize2, RefreshCw, Grid3X3, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface IssueActionToolbarProps {
  selectedCount: number
  onConvertToECR: () => void
  onApprove: () => void
  onClose: () => void
  onReject: () => void
}

export function IssueActionToolbar({
  selectedCount,
  onConvertToECR,
  onApprove,
  onClose,
  onReject,
}: IssueActionToolbarProps) {
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-[#fafafa] border-b border-[#e8e8e8]">
      {/* 转ECR */}
      <Button 
        size="sm" 
        variant="outline"
        className="h-8 text-xs border-[#fa8c16] text-[#fa8c16] hover:bg-[#fff7e6]"
        onClick={onConvertToECR}
        disabled={selectedCount !== 1}
      >
        <GitBranch className="h-3.5 w-3.5 mr-1" />
        转为ECR
      </Button>
      
      {/* 更多操作 */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 text-xs"
          >
            <Grid3X3 className="h-3.5 w-3.5 mr-1" />
            更多操作
            <ChevronDown className="h-3 w-3 ml-1" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-36">
          <DropdownMenuItem 
            className="text-xs"
            onClick={onApprove}
            disabled={selectedCount !== 1}
          >
            <CheckCircle className="h-3.5 w-3.5 mr-2 text-[#1890ff]" />
            审批通过
          </DropdownMenuItem>
          <DropdownMenuItem 
            className="text-xs"
            onClick={onClose}
            disabled={selectedCount !== 1}
          >
            <CheckCircle className="h-3.5 w-3.5 mr-2 text-[#52c41a]" />
            关闭问题
          </DropdownMenuItem>
          <DropdownMenuItem 
            className="text-xs"
            onClick={onReject}
            disabled={selectedCount !== 1}
          >
            <XCircle className="h-3.5 w-3.5 mr-2 text-[#f5222d]" />
            拒绝问题
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-xs">
            导出Excel
          </DropdownMenuItem>
          <DropdownMenuItem className="text-xs">
            导入问题
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      
      <div className="flex-1" />
      
      {/* 右侧工具 */}
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <Maximize2 className="h-4 w-4 text-[#8c8c8c]" />
      </Button>
      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
        <RefreshCw className="h-4 w-4 text-[#8c8c8c]" />
      </Button>
    </div>
  )
}
