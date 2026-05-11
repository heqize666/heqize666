"use client"

import { useState } from "react"
import { X, FileText, Clock, Users, AlertCircle, ChevronRight, Paperclip, MessageSquare, GitBranch, Link2, Send, XCircle, RotateCcw, Play, Archive, Download, Package, ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  type ChangeRequest, 
  type ChangeType,
  type AffectedItem,
  type ApprovalRecord,
  statusMap, 
  priorityMap, 
  typeMap, 
  categoryMap,
} from "@/lib/change-types"
import { useChangeStore } from "@/lib/change-store"
import { cn } from "@/lib/utils"
import type { BOMDiffItem } from "@/lib/workflow-store"
import { ECRDetailDialog } from "@/components/change/ecr-detail-dialog"

type ApprovalAction = 'submit' | 'approve' | 'reject' | 'return' | 'implement' | 'close'

interface ChangeDetailDialogProps {
  open: boolean
  item: ChangeRequest | null
  onClose: () => void
  onViewDetail?: (item: ChangeRequest) => void
  onApproval?: (item: ChangeRequest, action: ApprovalAction) => void
  affectedItems?: AffectedItem[]
  approvalRecords?: ApprovalRecord[]
  diffItems?: BOMDiffItem[]
}

export function ChangeDetailDialog({ 
  open,
  item, 
  onClose, 
  onViewDetail, 
  onApproval,
  affectedItems = [],
  approvalRecords = [],
  diffItems: diffItemsProp = []
}: ChangeDetailDialogProps) {
  // 优先使用 item 上直接存储的 diffItems（来自EBOM提交），fallback 到外部传入
  const diffItems = (item?.diffItems && item.diffItems.length > 0) ? item.diffItems : diffItemsProp
  const [activeTab, setActiveTab] = useState("basic")
  const [showECRPreview, setShowECRPreview] = useState(false)
  const { changes } = useChangeStore()

  // 从 store 查找关联的 ECR 对象（按单号匹配）
  const linkedECRItem = item?.linkedECR
    ? changes.find(c => c.changeNo === item.linkedECR && c.changeType === 'ECR') ?? null
    : null

  if (!item) return null

  const status = statusMap[item.status]
  const priority = priorityMap[item.priority]
  const type = typeMap[item.changeType]
  const category = categoryMap[item.category]

  // 判断可用的审批操作
  const getAvailableActions = (): ApprovalAction[] => {
    const actions: ApprovalAction[] = []
    switch (item.status) {
      case 'draft':
      case 'pending':
        actions.push('submit')
        break
      case 'reviewing':
        actions.push('approve', 'reject', 'return')
        break
      case 'approved':
        actions.push('implement', 'close')
        break
      case 'implemented':
        actions.push('close')
        break
    }
    return actions
  }

  const availableActions = getAvailableActions()

  const handleViewRelated = (changeNo: string) => {
    const relatedItem = changes.find(c => c.changeNo === changeNo)
    if (relatedItem && onViewDetail) {
      onViewDetail(relatedItem)
    }
  }

  return (
    <>
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] h-[90vh] max-w-none sm:max-w-none p-0 gap-0 overflow-hidden flex flex-col" showCloseButton={false}>
        {/* 头部 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e5e9ef] bg-[#fafbfc] shrink-0 h-[60px]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#1890ff]" />
              <span className="text-lg font-medium text-[#262626]">变更单信息</span>
            </div>
            <span 
              className="px-2 py-0.5 rounded text-xs font-medium"
              style={{ color: type.color, backgroundColor: `${type.color}15` }}
            >
              {type.label}
            </span>
            <span className="text-sm text-[#1890ff] font-medium">{item.changeNo}</span>
            <span 
              className="px-2 py-0.5 rounded text-xs"
              style={{ color: status.color, backgroundColor: status.bgColor }}
            >
              {status.label}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-[#999] hover:text-[#333] hover:bg-[#f0f0f0]"
            onClick={(e) => {
              e.stopPropagation()
              onClose()
            }}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          {/* 基本信息表单区 */}
          <div className="p-6 border-b border-[#e5e9ef] bg-white shrink-0 h-auto">
            <div className="grid grid-cols-4 gap-x-8 gap-y-4">
              {/* 第一行 */}
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]"><span className="text-[#f5222d]">*</span> 申请人</Label>
                <Input value={item.requestor} readOnly className="h-8 text-sm bg-[#fafafa]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]"><span className="text-[#f5222d]">*</span> 设计人</Label>
                <Input value={item.implementor || 'admin'} readOnly className="h-8 text-sm bg-[#fafafa]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]">ECN责任人</Label>
                <Input value={item.reviewer} readOnly className="h-8 text-sm bg-[#fafafa]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]">部门</Label>
                <Input value={item.department} readOnly className="h-8 text-sm bg-[#fafafa]" />
              </div>

              {/* 第二行 */}
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]">变更类型</Label>
                <Input value={category} readOnly className="h-8 text-sm bg-[#fafafa]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]">变更原因</Label>
                <Input value={item.description?.substring(0, 20) || '-'} readOnly className="h-8 text-sm bg-[#fafafa]" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]">紧急程度</Label>
                <div className="h-8 flex items-center">
                  <span 
                    className="px-2 py-0.5 rounded text-xs"
                    style={{ color: priority.color, backgroundColor: priority.bgColor }}
                  >
                    {priority.label}
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-[#666]">截止日期</Label>
                <Input value={item.dueDate} readOnly className="h-8 text-sm bg-[#fafafa]" />
              </div>

              {/* 关联ECR — 跨整行显示 */}
              {(item.linkedECR || linkedECRItem) && (
                <div className="col-span-4 space-y-1.5">
                  <Label className="text-xs text-[#666]">关联ECR单</Label>
                  <div
                    className="flex items-center gap-3 px-3 py-2 rounded-md border border-[#1890ff] bg-[#e6f7ff] cursor-pointer hover:bg-[#bae7ff] transition-colors w-fit min-w-[280px]"
                    onClick={() => linkedECRItem && setShowECRPreview(true)}
                    title={linkedECRItem ? '点击查看ECR详情' : ''}
                  >
                    <Link2 className="h-3.5 w-3.5 text-[#1890ff] shrink-0" />
                    <span className="text-sm font-medium text-[#1890ff]">{item.linkedECR}</span>
                    {linkedECRItem && (
                      <>
                        <span className="text-xs text-[#595959] truncate max-w-[240px]">{linkedECRItem.title}</span>
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded shrink-0"
                          style={{ color: statusMap[linkedECRItem.status]?.color, backgroundColor: statusMap[linkedECRItem.status]?.bgColor }}
                        >
                          {statusMap[linkedECRItem.status]?.label}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-[#1890ff] shrink-0 ml-auto" />
                      </>
                    )}
                    {!linkedECRItem && (
                      <span className="text-xs text-[#8c8c8c]">（ECR单未找到）</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 操作按钮 */}
            <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[#f0f0f0]">
              <Button size="sm" variant="outline" className="h-8 text-xs text-[#1890ff] border-[#1890ff]">
                <GitBranch className="h-3.5 w-3.5 mr-1.5" />
                影响分析
              </Button>
              
              <div className="flex-1" />
              
              <Input placeholder="物料编码" className="h-8 w-32 text-xs" />
              <Input placeholder="物料名称" className="h-8 w-32 text-xs" />
              <Button size="sm" variant="outline" className="h-8 text-xs text-[#1890ff] border-[#1890ff]">
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                查看平BOM(展开)变更
              </Button>
            </div>
          </div>

          {/* 影响机台信息区域 - 仅当有机台数据时显示 */}
          {item.affectedMachines && item.affectedMachines.length > 0 && (
            <div className="px-6 py-4 border-b border-[#e5e9ef] bg-[#f0f7ff] shrink-0">
              <div className="flex items-center gap-2 mb-3">
                <Package className="h-4 w-4 text-[#1890ff]" />
                <span className="text-sm font-medium text-[#262626]">影响机台</span>
                <span className="text-xs text-[#999]">
                  ({item.affectedMachines.reduce((sum, p) => sum + p.machines.length, 0)}台)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {item.affectedMachines.map((project) => (
                  <div key={project.projectId} className="bg-white rounded-lg border border-[#e8e8e8] p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-[#1890ff]">{project.projectId}</span>
                      <span className="text-xs text-[#52c41a]">{project.machines.length}台</span>
                    </div>
                    <div className="text-sm text-[#333] mb-2">{project.productName}</div>
                    <div className="space-y-1">
                      {project.machines.map((machine) => (
                        <div key={machine.id} className="flex items-center justify-between text-xs">
                          <span className="text-[#666]">{machine.machineNo}</span>
                          <span className={cn(
                            "px-1.5 py-0.5 rounded",
                            machine.status === '运行中' && "bg-green-50 text-green-600",
                            machine.status === '维护中' && "bg-yellow-50 text-yellow-600",
                            machine.status === '调试中' && "bg-blue-50 text-blue-600",
                            machine.status === '停机' && "bg-red-50 text-red-600"
                          )}>
                            {machine.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 变更明细表格区 */}
          <div className="flex-1 flex flex-col overflow-hidden min-h-0">
            {/* 表格标题 */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-[#e5e9ef] bg-[#fafafa] shrink-0 h-[48px]">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#1890ff]" />
                <span className="text-sm font-medium text-[#262626]">变更明细</span>
                <span className="text-xs text-[#999]">({diffItems.length}项)</span>
              </div>
              <div className="flex items-center gap-3">
                <Button size="sm" variant="outline" className="h-7 text-xs">
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  导出数据
                </Button>
                <span className="text-xs text-[#666]">填写格式:</span>
                <Button size="sm" className="h-7 text-xs bg-[#722ed1] hover:bg-[#531dab]">
                  批量
                </Button>
              </div>
            </div>

            {/* 表格内容 */}
            <div className="flex-1 overflow-auto min-h-0">
              <table className="w-full text-xs border-collapse min-w-[1400px]">
                <thead className="bg-[#fafafa] sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-12">序号</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">类型</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[140px]">父项名称</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[100px]">零件编码</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[140px]">零件名称</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-20">规格型号</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">材质</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">表面处理</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">热处理</th>
                    <th className="px-3 py-2.5 text-center font-medium text-[#666] border-b border-[#e8e8e8] w-12">分子</th>
                    <th className="px-3 py-2.5 text-center font-medium text-[#666] border-b border-[#e8e8e8] w-12">分母</th>
                    <th className="px-3 py-2.5 text-center font-medium text-[#666] border-b border-[#e8e8e8] w-16">影响用量</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[100px]">变更原因</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">ERP版本</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">修订版</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[100px]">工程师备注</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-20">升版采购情况</th>
                    <th className="px-3 py-2.5 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">生产在制</th>
                  </tr>
                </thead>
                <tbody>
                  {diffItems.length > 0 ? (
                    diffItems.map((diffItem, index) => (
                      <tr 
                        key={diffItem.id} 
                        className={cn(
                          "hover:bg-[#f5f5f5] transition-colors",
                          diffItem.type === 'add' && "bg-[#f6ffed]",
                          diffItem.type === 'delete' && "bg-[#fff1f0]",
                          diffItem.type === 'modify' && "bg-[#fffbe6]"
                        )}
                      >
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{index + 1}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0]">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-xs font-medium",
                            diffItem.type === 'add' && "bg-[#52c41a] text-white",
                            diffItem.type === 'delete' && "bg-[#f5222d] text-white",
                            diffItem.type === 'modify' && "bg-[#fa8c16] text-white"
                          )}>
                            {diffItem.type === 'add' ? '新增' : diffItem.type === 'delete' ? '删除' : '修改'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.parentName || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0]">
                          <span className="text-[#1890ff] cursor-pointer hover:underline">{diffItem.partNo}</span>
                        </td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.partName}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.specModel || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.material || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.surfaceTreatment || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.heatTreatment || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333] text-center">{diffItem.numerator}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333] text-center">{diffItem.denominator}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333] text-center">{diffItem.affectedQty || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.changeReason || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.erpVersion || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.revision || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.engineerRemark || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.purchaseStatus || '-'}</td>
                        <td className="px-3 py-2.5 border-b border-[#f0f0f0] text-[#333]">{diffItem.productionStatus || '-'}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={18} className="px-3 py-12 text-center text-[#999] border-b border-[#f0f0f0]">
                        暂无变更明细数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* 关联ECR详情预览弹窗 */}
    {linkedECRItem && (
      <ECRDetailDialog
        open={showECRPreview}
        item={linkedECRItem}
        onClose={() => setShowECRPreview(false)}
      />
    )}
  </>
  )
}
