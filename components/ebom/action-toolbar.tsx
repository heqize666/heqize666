"use client"

import { 
  Plus, 
  Edit, 
  FileUp, 
  Undo2, 
  ArrowLeftRight, 
  RefreshCw, 
  Link,
  Trash2, 
  Grid3X3, 
  ChevronDown,
  Maximize2,
  RotateCcw,
  Clock,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface EBOMActionToolbarProps {
  selectedCount: number
  onAdd: () => void
  onEdit: () => void
  onSubmit: () => void
  onCancelCheckout: () => void
  onWithdrawRelease: () => void
  onLatestReleased: () => void
  onLatestReference: () => void
  onDelete: () => void
  onCheckout: () => void
  onCheckin: () => void
  onViewProject: () => void
  onEditRemark: () => void
  onLongLeadTime: () => void
}

export function EBOMActionToolbar({
  selectedCount,
  onAdd,
  onEdit,
  onSubmit,
  onCancelCheckout,
  onWithdrawRelease,
  onLatestReleased,
  onLatestReference,
  onDelete,
  onCheckout,
  onCheckin,
  onViewProject,
  onEditRemark,
  onLongLeadTime,
}: EBOMActionToolbarProps) {
  const hasSelection = selectedCount > 0

  return (
    <div className="bg-white border-b border-[#e5e9ef] px-4 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        {/* 新增 */}
        <Button
          size="sm"
          className="h-8 px-3 bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
          onClick={onAdd}
        >
          <Plus className="h-4 w-4 mr-1" />
          新增
        </Button>

        {/* 编辑 */}
        <Button
          size="sm"
          className="h-8 px-3 bg-[#52c41a] hover:bg-[#45a814] text-white"
          onClick={onEdit}
          disabled={selectedCount !== 1}
        >
          <Edit className="h-4 w-4 mr-1" />
          编辑
        </Button>

        {/* 提交BOM */}
        <Button
          size="sm"
          className="h-8 px-3 bg-[#13c2c2] hover:bg-[#0da0a0] text-white"
          onClick={onSubmit}
          disabled={!hasSelection}
        >
          <FileUp className="h-4 w-4 mr-1" />
          提交BOM
        </Button>

        {/* 撤销检出 */}
        <Button
          size="sm"
          variant="outline"
          className="h-8 px-3 border-[#d9d9d9] text-[#666] hover:bg-[#f5f5f5]"
          onClick={onCancelCheckout}
          disabled={!hasSelection}
        >
          <Undo2 className="h-4 w-4 mr-1" />
          撤销检出
        </Button>

        {/* 撤回发布 */}
        <Button
          size="sm"
          variant="outline"
          className="h-8 px-3 border-[#faad14] text-[#faad14] hover:bg-[#fffbe6]"
          onClick={onWithdrawRelease}
          disabled={!hasSelection}
        >
          <ArrowLeftRight className="h-4 w-4 mr-1" />
          撤回发布
        </Button>

        {/* 最新发布结构 */}
        <Button
          size="sm"
          className="h-8 px-3 bg-[#1890ff] hover:bg-[#096dd9] text-white"
          onClick={onLatestReleased}
          disabled={selectedCount !== 1}
        >
          <RefreshCw className="h-4 w-4 mr-1" />
          最新发布结构
        </Button>

        {/* 最新引用结构 */}
        <Button
          size="sm"
          className="h-8 px-3 bg-[#1890ff] hover:bg-[#096dd9] text-white"
          onClick={onLatestReference}
          disabled={selectedCount !== 1}
        >
          <Link className="h-4 w-4 mr-1" />
          最新引用结构
        </Button>

        {/* 删除 */}
        <Button
          size="sm"
          className="h-8 px-3 bg-[#ff4d4f] hover:bg-[#d9363e] text-white"
          onClick={onDelete}
          disabled={!hasSelection}
        >
          <Trash2 className="h-4 w-4 mr-1" />
          删除
        </Button>

        {/* 业务操作 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-3 border-[#d9d9d9] text-[#333]"
            >
              <Grid3X3 className="h-4 w-4 mr-1" />
              业务操作
              <ChevronDown className="h-4 w-4 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-44">
            <DropdownMenuItem onClick={onCheckout}>
              检出
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onCheckin}>
              检入
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onViewProject}>
              查看项目
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onEditRemark}>
              编辑备注
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onLongLeadTime}>
              <Clock className="h-4 w-4 mr-2 text-[#666]" />
              长交期管理
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              导出Excel
            </DropdownMenuItem>
            <DropdownMenuItem>
              批量导入
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-[#666]"
        >
          <Grid3X3 className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-[#666]"
        >
          <Maximize2 className="h-4 w-4" />
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-8 w-8 p-0 text-[#666]"
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
