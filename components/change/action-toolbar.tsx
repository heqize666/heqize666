"use client"

import { Plus, Trash2, FileText, Send, CheckCircle, XCircle, Download, Upload, Maximize2, RefreshCw, ChevronDown, ArrowRightLeft, GitBranch, BarChart3, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu"
import { type ChangeType, typeMap, changeFlowMap } from "@/lib/change-types"

interface ChangeActionToolbarProps {
  onNewChange?: (type: ChangeType) => void
  selectedCount?: number
  currentType?: ChangeType | 'all'
  onBatchConvert?: (targetType: ChangeType) => void
  onBatchDelete?: () => void
  onBatchSubmit?: () => void
}

export function ChangeActionToolbar({ 
  onNewChange, 
  selectedCount = 0,
  currentType = 'all',
  onBatchConvert,
  onBatchDelete,
  onBatchSubmit
}: ChangeActionToolbarProps) {
  
  // 获取可用的转换目标类型
  const getConvertTargets = (): ChangeType[] => {
    if (currentType === 'all') return ['ECN', 'ECO']
    return changeFlowMap[currentType]?.canConvertTo || []
  }

  const convertTargets = getConvertTargets()

  return (
    <div className="flex items-center justify-between px-4 py-2 bg-white border-b border-[#e5e9ef]">
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button className="h-7 px-3 bg-[#4a90d9] hover:bg-[#357abd] text-white text-xs">
              <Plus className="h-3.5 w-3.5 mr-1" />
              新建
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="text-xs">
            {currentType !== 'all' ? (
              <DropdownMenuItem onClick={() => onNewChange?.(currentType as ChangeType)}>
                <span 
                  className="w-2 h-2 rounded-full mr-2" 
                  style={{ backgroundColor: typeMap[currentType as ChangeType].color }} 
                />
                新建 {typeMap[currentType as ChangeType].fullName}
              </DropdownMenuItem>
            ) : (
              <>
                <DropdownMenuItem onClick={() => onNewChange?.('ECR')}>
                  <span 
                    className="w-2 h-2 rounded-full mr-2" 
                    style={{ backgroundColor: typeMap.ECR.color }} 
                  />
                  ECR (工程变更请求)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onNewChange?.('ECN')}>
                  <span 
                    className="w-2 h-2 rounded-full mr-2" 
                    style={{ backgroundColor: typeMap.ECN.color }} 
                  />
                  ECN (工程变更通知)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onNewChange?.('ECO')}>
                  <span 
                    className="w-2 h-2 rounded-full mr-2" 
                    style={{ backgroundColor: typeMap.ECO.color }} 
                  />
                  ECO (工程变更单)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onNewChange?.('DCN')}>
                  <span 
                    className="w-2 h-2 rounded-full mr-2" 
                    style={{ backgroundColor: typeMap.DCN.color }} 
                  />
                  DCN (设计变更通知)
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button 
          variant="outline" 
          className="h-7 px-3 text-xs border-[#f5222d] text-[#f5222d] hover:bg-[#fff1f0] hover:text-[#f5222d]"
          disabled={selectedCount === 0}
          onClick={onBatchDelete}
        >
          <Trash2 className="h-3.5 w-3.5 mr-1" />
          删除
          {selectedCount > 0 && ` (${selectedCount})`}
        </Button>

        {/* 批量转换 */}
        {convertTargets.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline" 
                className="h-7 px-3 text-xs border-[#52c41a] text-[#52c41a] hover:bg-[#f6ffed]"
                disabled={selectedCount === 0}
              >
                <ArrowRightLeft className="h-3.5 w-3.5 mr-1" />
                批量转换
                <ChevronDown className="h-3 w-3 ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="text-xs">
              {convertTargets.map((target) => (
                <DropdownMenuItem key={target} onClick={() => onBatchConvert?.(target)}>
                  <span 
                    className="w-2 h-2 rounded-full mr-2" 
                    style={{ backgroundColor: typeMap[target].color }} 
                  />
                  转换为 {typeMap[target].label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-7 px-3 text-xs border-[#d9d9d9] text-[#666]">
              <GitBranch className="h-3.5 w-3.5 mr-1" />
              批量操作
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="text-xs">
            <DropdownMenuItem disabled={selectedCount === 0} onClick={onBatchSubmit}>
              <Send className="h-3.5 w-3.5 mr-2 text-[#4a90d9]" />
              批量提交
            </DropdownMenuItem>
            <DropdownMenuItem disabled={selectedCount === 0}>
              <CheckCircle className="h-3.5 w-3.5 mr-2 text-[#52c41a]" />
              批量审批
            </DropdownMenuItem>
            <DropdownMenuItem disabled={selectedCount === 0}>
              <XCircle className="h-3.5 w-3.5 mr-2 text-[#f5222d]" />
              批量驳回
            </DropdownMenuItem>
            <DropdownMenuItem disabled={selectedCount === 0}>
              <RotateCcw className="h-3.5 w-3.5 mr-2 text-[#fa8c16]" />
              批量退回
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={selectedCount === 0}>
              <Download className="h-3.5 w-3.5 mr-2" />
              导出选中
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-7 px-3 text-xs border-[#d9d9d9] text-[#666]">
              <FileText className="h-3.5 w-3.5 mr-1" />
              更多
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="text-xs">
            <DropdownMenuItem>
              <Upload className="h-3.5 w-3.5 mr-2" />
              导入变更单
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Download className="h-3.5 w-3.5 mr-2" />
              导出全部
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <BarChart3 className="h-3.5 w-3.5 mr-2" />
                报表分析
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="text-xs">
                <DropdownMenuItem>变更统计报表</DropdownMenuItem>
                <DropdownMenuItem>变更趋势分析</DropdownMenuItem>
                <DropdownMenuItem>变更效率分析</DropdownMenuItem>
                <DropdownMenuItem>变更成本分析</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>
                <GitBranch className="h-3.5 w-3.5 mr-2" />
                流程视图
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="text-xs">
                <DropdownMenuItem>变更流程图</DropdownMenuItem>
                <DropdownMenuItem>关联关系图</DropdownMenuItem>
                <DropdownMenuItem>审批路径图</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>

        {selectedCount > 0 && (
          <span className="text-xs text-[#666] ml-2">
            已选择 <span className="text-[#4a90d9] font-medium">{selectedCount}</span> 项
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* 当前视图类型指示 */}
        {currentType !== 'all' && (
          <span 
            className="px-2 py-0.5 rounded text-[10px] font-medium mr-2"
            style={{ 
              color: typeMap[currentType].color, 
              backgroundColor: `${typeMap[currentType].color}15` 
            }}
          >
            {typeMap[currentType].fullName}
          </span>
        )}
        <button className="p-1.5 text-[#666] hover:text-[#333] hover:bg-[#f0f0f0] rounded" title="全屏">
          <Maximize2 className="h-4 w-4" />
        </button>
        <button className="p-1.5 text-[#666] hover:text-[#333] hover:bg-[#f0f0f0] rounded" title="刷新">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
