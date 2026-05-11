"use client"

import {
  Plus, Trash2, FileOutput, GitCompare, Send,
  RotateCcw, FilePen, CheckCircle, XCircle, ChevronDown, Ban, ListChecks,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { SuperBOMRecord } from "@/lib/super-bom-types"

interface ActionToolbarProps {
  selectedCount: number
  selectedRecord?: SuperBOMRecord | null
  onAdd: () => void
  onEdit: () => void
  onDelete: () => void
  onPublish: () => void
  onDisable: () => void
  onEnable: () => void
  onVoid: () => void
  onCompareVersions: () => void
  onExport: (format: "excel" | "pdf") => void
  onConfigure: () => void
  onAttrConfigure: () => void
}

export function SuperBOMActionToolbar({
  selectedCount,
  selectedRecord,
  onAdd,
  onEdit,
  onDelete,
  onPublish,
  onDisable,
  onEnable,
  onVoid,
  onCompareVersions,
  onExport,
  onConfigure,
  onAttrConfigure,
}: ActionToolbarProps) {
  const hasOne = selectedCount === 1
  const hasAny = selectedCount > 0
  const status = selectedRecord?.status

  // 状态规则（按规格书）:
  // 编辑：创建中 或 已发布（已发布状态允许继续修改内容）
  // 发布：仅创建中（且需有约束关系，由store层校验）
  // 禁用：已发布（含已发布状态）
  // 取消禁用：已禁用
  // 删除：仅创建中（驳回状态也可删，此处简化为创建中）
  // 废弃：已生成订单BOM时不可删除，只能废弃（此处针对已发布且hasOrderBOM）
  const canEdit      = hasOne && (status === "创建中" || status === "已发布")
  const canPublish   = hasOne && status === "创建中"
  const canDisable   = hasOne && status === "已发布"
  const canEnable    = hasOne && status === "已禁用"
  const canDelete    = hasAny && selectedRecord?.status === "创建中"
  const canVoid      = hasOne && status === "已发布" && !!selectedRecord?.hasOrderBOM
  const canCompare   = hasOne && (selectedRecord?.versions?.length ?? 0) > 1
  const canConfigure = hasOne && status === "已发布"

  return (
    <div className="bg-white border-b border-[#e5e9ef] px-4 py-2 flex items-center gap-2 flex-wrap shrink-0">
      {/* 新增 */}
      <Button
        size="sm"
        className="h-7 px-3 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
        onClick={onAdd}
      >
        <Plus className="h-3.5 w-3.5 mr-1" />
        新增模板
      </Button>

      {/* 编辑 */}
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-3 text-xs border-[#dce0e8]"
        disabled={!canEdit}
        onClick={onEdit}
      >
        <FilePen className="h-3.5 w-3.5 mr-1" />
        编辑
      </Button>

      <div className="w-px h-5 bg-[#e5e9ef]" />

      {/* 发布（创建中 → 已发布） */}
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-3 text-xs border-[#dce0e8] text-[#1677ff] disabled:text-[#bfbfbf]"
        disabled={!canPublish}
        onClick={onPublish}
        title="发布前需维护约束关系"
      >
        <Send className="h-3.5 w-3.5 mr-1" />
        发布
      </Button>

      {/* 禁用（已发布 → 已禁用） */}
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-3 text-xs border-[#dce0e8] text-orange-500 disabled:text-[#bfbfbf]"
        disabled={!canDisable}
        onClick={onDisable}
      >
        <Ban className="h-3.5 w-3.5 mr-1" />
        禁用
      </Button>

      {/* 取消禁用（已禁用 → 已发布） */}
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-3 text-xs border-[#dce0e8] text-green-600 disabled:text-[#bfbfbf]"
        disabled={!canEnable}
        onClick={onEnable}
      >
        <CheckCircle className="h-3.5 w-3.5 mr-1" />
        取消禁用
      </Button>

      <div className="w-px h-5 bg-[#e5e9ef]" />

      {/* 删除（仅创建中可删除） */}
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-3 text-xs border-[#dce0e8] text-red-500 disabled:text-[#bfbfbf]"
        disabled={!canDelete}
        onClick={onDelete}
        title={'仅"创建中"状态的模板可删除'}
      >
        <Trash2 className="h-3.5 w-3.5 mr-1" />
        删除
      </Button>

      {/* 废弃（已生成订单BOM时，用废弃替代删除） */}
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-3 text-xs border-[#dce0e8] text-[#999] disabled:text-[#bfbfbf]"
        disabled={!canVoid}
        onClick={onVoid}
        title="已生成订单BOM的模板只能废弃，不能删除"
      >
        <XCircle className="h-3.5 w-3.5 mr-1" />
        废弃
      </Button>

      <div className="w-px h-5 bg-[#e5e9ef]" />

      {/* 选配BOM（原有引导模式） */}
      <Button
        size="sm"
        className="h-7 px-3 text-xs bg-[#52c41a] hover:bg-[#389e0d] text-white disabled:bg-[#d9f7be] disabled:text-[#8c8c8c]"
        disabled={!canConfigure}
        onClick={onConfigure}
        title="对已发布的超级BOM模板进行选配，生成订单BOM"
      >
        <ListChecks className="h-3.5 w-3.5 mr-1" />
        选配BOM
      </Button>

      {/* 属性选配（新：按物料属性平铺表格选配） */}
      <Button
        size="sm"
        className="h-7 px-3 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white disabled:bg-[#bae0ff] disabled:text-[#8c8c8c]"
        disabled={!canConfigure}
        onClick={onAttrConfigure}
        title="通过物料属性平铺表格进行选配"
      >
        <ListChecks className="h-3.5 w-3.5 mr-1" />
        属性选配
      </Button>

      <div className="w-px h-5 bg-[#e5e9ef]" />

      {/* 版本对比 */}
      <Button
        variant="outline"
        size="sm"
        className="h-7 px-3 text-xs border-[#dce0e8]"
        disabled={!canCompare}
        onClick={onCompareVersions}
      >
        <GitCompare className="h-3.5 w-3.5 mr-1" />
        版本对比
      </Button>

      {/* 导出 */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-3 text-xs border-[#dce0e8]"
            disabled={!hasAny}
          >
            <FileOutput className="h-3.5 w-3.5 mr-1" />
            导出
            <ChevronDown className="h-3 w-3 ml-1" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => onExport("excel")} className="text-xs">
            导出 Excel
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onExport("pdf")} className="text-xs">
            导出 PDF
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {hasAny && (
        <span className="ml-1 text-xs text-[#666]">已选 {selectedCount} 条</span>
      )}

      {/* 状态规则说明 */}
      <div className="ml-auto flex items-center gap-1 text-[10px] text-[#bfbfbf]">
        <span>创建中</span>
        <span>→</span>
        <span>已发布</span>
        <span>→</span>
        <span>已禁用</span>
      </div>
    </div>
  )
}
