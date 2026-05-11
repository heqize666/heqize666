"use client"

import { useState } from "react"
import { X, FileText, Clock, Users, CheckCircle, AlertCircle, ChevronRight, Paperclip, MessageSquare, GitBranch, ArrowRightLeft, Link2, Send, XCircle, RotateCcw, Play, Archive, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  type ChangeRequest, 
  type ChangeType,
  type AffectedItem,
  type ApprovalRecord,
  statusMap, 
  priorityMap, 
  typeMap, 
  categoryMap,
  workflowStepsByType,
  changeFlowMap,
  mockChangeRelations,
} from "@/lib/change-types"
import { useChangeStore } from "@/lib/change-store"
import { cn } from "@/lib/utils"
import { ConvertDialog } from "./convert-dialog"
import { RelationPanel } from "./relation-panel"
import type { BOMDiffItem } from "@/lib/workflow-store"

type ApprovalAction = 'submit' | 'approve' | 'reject' | 'return' | 'implement' | 'close'

interface DetailPanelProps {
  item: ChangeRequest | null
  onClose: () => void
  onViewDetail?: (item: ChangeRequest) => void
  onEdit?: (item: ChangeRequest) => void
  onApproval?: (item: ChangeRequest, action: ApprovalAction) => void
  affectedItems?: AffectedItem[]
  approvalRecords?: ApprovalRecord[]
  diffItems?: BOMDiffItem[]  // 变更明细项
}

export function DetailPanel({ 
  item, 
  onClose, 
  onViewDetail,
  onEdit,
  onApproval,
  affectedItems = [],
  approvalRecords = [],
  diffItems = []
}: DetailPanelProps) {
  const [activeTab, setActiveTab] = useState("basic")
  const [showConvertDialog, setShowConvertDialog] = useState(false)
  const { changes, convertChange } = useChangeStore()

  if (!item) return null

  const status = statusMap[item.status]
  const priority = priorityMap[item.priority]
  const type = typeMap[item.changeType]
  const category = categoryMap[item.category]

  // 根据变更类型获取流程步骤
  const workflowSteps = workflowStepsByType[item.changeType]
  const canConvert = changeFlowMap[item.changeType]?.canConvertTo.length > 0 && 
    !['closed', 'rejected'].includes(item.status)

  // 计算当前步骤
  const getStepStatus = (index: number) => {
    const totalSteps = workflowSteps.length
    const progressPerStep = 100 / totalSteps
    const currentStepIndex = Math.floor(item.progress / progressPerStep)
    
    if (index < currentStepIndex) return 'done'
    if (index === currentStepIndex) return 'current'
    return 'pending'
  }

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

  const handleConvert = (targetType: ChangeType, data: Partial<ChangeRequest>) => {
    convertChange(item.id, targetType, data)
    setShowConvertDialog(false)
  }

  return (
    <>
      <div className="w-full bg-white flex flex-col h-full overflow-hidden">
        {/* 头部 */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e9ef] bg-[#fafbfc] shrink-0">
          <div className="flex items-center gap-2">
            <span 
              className="px-1.5 py-0.5 rounded text-[10px] font-medium"
              style={{ color: type.color, backgroundColor: `${type.color}15` }}
            >
              {type.label}
            </span>
            <span className="text-sm font-medium text-[#333]">{item.changeNo}</span>
          </div>
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                onClick={() => onEdit(item)}
                className="flex items-center gap-1 px-2 py-1 text-xs text-[#1890ff] border border-[#1890ff] hover:bg-[#e6f7ff] rounded"
                title="编辑内容"
              >
                <Pencil className="h-3 w-3" />
                编辑内容
              </button>
            )}
            {canConvert && (
              <button 
                onClick={() => setShowConvertDialog(true)}
                className="p-1.5 text-[#4a90d9] hover:bg-[#e6f7ff] rounded"
                title="转换变更单"
              >
                <ArrowRightLeft className="h-4 w-4" />
              </button>
            )}
            <button 
              onClick={(e) => {
                e.stopPropagation()
                onClose()
              }}
              className="p-1 text-[#999] hover:text-[#666] hover:bg-[#f0f0f0] rounded"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 标题和状态 */}
        <div className="px-4 py-3 border-b border-[#e5e9ef]">
          <h3 className="text-sm font-medium text-[#333] mb-2">{item.title}</h3>
          <div className="flex items-center gap-2">
            <span 
              className="px-2 py-0.5 rounded text-xs"
              style={{ color: status.color, backgroundColor: status.bgColor }}
            >
              {status.label}
            </span>
            <span 
              className="px-2 py-0.5 rounded text-xs"
              style={{ color: priority.color, backgroundColor: priority.bgColor }}
            >
              {priority.label}优先级
            </span>
            <span className="text-xs text-[#666] ml-auto">
              {type.fullName}
            </span>
          </div>
        </div>

        {/* 流程进度 */}
        <div className="px-4 py-3 border-b border-[#e5e9ef]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#666]">流程进度</span>
            <span className="text-xs text-[#4a90d9] font-medium">{item.progress}%</span>
          </div>
          <div className="w-full h-2 bg-[#e5e9ef] rounded-full overflow-hidden mb-3">
            <div 
              className="h-full rounded-full transition-all"
              style={{ 
                width: `${item.progress}%`,
                backgroundColor: item.progress === 100 ? '#52c41a' : '#4a90d9'
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px]">
            {workflowSteps.map((step, index) => {
              const stepStatus = getStepStatus(index)
              return (
                <div key={step.key} className="flex flex-col items-center">
                  <div 
                    className={cn(
                      "w-4 h-4 rounded-full flex items-center justify-center text-white text-[8px]",
                      stepStatus === 'done' && "bg-[#52c41a]",
                      stepStatus === 'current' && "bg-[#4a90d9]",
                      stepStatus === 'pending' && "bg-[#d9d9d9]"
                    )}
                  >
                    {stepStatus === 'done' ? '✓' : index + 1}
                  </div>
                  <span className={cn(
                    "mt-1 whitespace-nowrap",
                    stepStatus === 'current' && "text-[#4a90d9] font-medium",
                    stepStatus === 'pending' && "text-[#999]",
                    stepStatus === 'done' && "text-[#52c41a]"
                  )}>
                    {step.name}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* 标签页内容 */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full justify-start px-4 h-9 bg-transparent border-b border-[#e5e9ef] rounded-none">
            <TabsTrigger 
              value="basic" 
              className="text-xs data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
            >
              基本信息
            </TabsTrigger>
            {(item.changeType === 'ECN' || item.changeType === 'ECR') && diffItems.length > 0 && (
              <TabsTrigger 
                value="diff" 
                className="text-xs data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
              >
                变更明细 ({diffItems.length})
              </TabsTrigger>
            )}
            <TabsTrigger 
              value="affected" 
              className="text-xs data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
            >
              影响范围 ({affectedItems.length})
            </TabsTrigger>
            <TabsTrigger 
              value="relation" 
              className="text-xs data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
            >
              关联变更
            </TabsTrigger>
            <TabsTrigger 
              value="approval" 
              className="text-xs data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
            >
              审批记录 ({approvalRecords.length})
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="basic" className="mt-0 p-4">
              <div className="space-y-3">
                <InfoRow label="变更类型" value={type.fullName} />
                <InfoRow label="变更分类" value={category} />
                <InfoRow label="申请人" value={item.requestor} />
                <InfoRow label="申请部门" value={item.department} />
                <InfoRow label="创建日期" value={item.createDate} />
                <InfoRow label="要求完成日期" value={item.dueDate} />
                <InfoRow label="当前审核人" value={item.reviewer || '-'} />
                <InfoRow label="审批人" value={item.approver || '-'} />
                <InfoRow label="实施人" value={item.implementor || '-'} />
                <div className="pt-2 border-t border-[#e5e9ef]">
                  <span className="text-xs text-[#666] block mb-1">变更描述</span>
                  <p className="text-xs text-[#333] leading-relaxed">{item.description || '暂无描述'}</p>
                </div>
                
                {/* 可转换提示 */}
                {canConvert && (
                  <div className="pt-2 border-t border-[#e5e9ef]">
                    <div className="flex items-center gap-2 p-2 bg-[#e6f7ff] rounded text-xs text-[#1890ff]">
                      <ArrowRightLeft className="h-3.5 w-3.5" />
                      <span>
                        此{type.label}可转换为: {changeFlowMap[item.changeType].canConvertTo.map(t => typeMap[t].label).join('、')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* 变更明细 Tab */}
            <TabsContent value="diff" className="mt-0 p-0">
              <div className="flex flex-col h-full">
                {/* 标题栏 */}
                <div className="flex items-center justify-between px-4 py-2 border-b border-[#e8e8e8] bg-[#fafafa]">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[#1890ff]" />
                    <span className="text-xs font-medium text-[#262626]">变更明细</span>
                    <span className="text-[10px] text-[#999]">({diffItems.length}项)</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px]">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-sm bg-[#52c41a]" />
                      <span className="text-[#52c41a]">新增</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-sm bg-[#fa8c16]" />
                      <span className="text-[#fa8c16]">修改</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-sm bg-[#f5222d]" />
                      <span className="text-[#f5222d]">删除</span>
                    </span>
                  </div>
                </div>
                
                {/* 表格 */}
                {diffItems.length > 0 ? (
                  <div className="overflow-auto flex-1">
                    <table className="w-full text-[10px] border-collapse min-w-[800px]">
                      <thead className="bg-[#fafafa] sticky top-0">
                        <tr>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-10">序号</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-14">类型</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[100px]">父项名称</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[90px]">零件编码</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[100px]">零件名称</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">规格型号</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-14">材质</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-14">表面处理</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-14">热处理</th>
                          <th className="px-2 py-2 text-center font-medium text-[#666] border-b border-[#e8e8e8] w-10">分子</th>
                          <th className="px-2 py-2 text-center font-medium text-[#666] border-b border-[#e8e8e8] w-10">分母</th>
                          <th className="px-2 py-2 text-center font-medium text-[#666] border-b border-[#e8e8e8] w-14">影响用量</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[80px]">变更原因</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-14">ERP版本</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-14">修订版</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] min-w-[80px]">工程师备注</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-16">升版采购情况</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-14">生产在制</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diffItems.map((diffItem, index) => (
                          <tr 
                            key={diffItem.id} 
                            className={cn(
                              "hover:bg-[#f5f5f5]",
                              diffItem.type === 'add' && "bg-[#f6ffed]",
                              diffItem.type === 'delete' && "bg-[#fff1f0]",
                              diffItem.type === 'modify' && "bg-[#fffbe6]"
                            )}
                          >
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{index + 1}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0]">
                              <span className={cn(
                                "px-1.5 py-0.5 rounded text-[10px] font-medium",
                                diffItem.type === 'add' && "bg-[#52c41a] text-white",
                                diffItem.type === 'delete' && "bg-[#f5222d] text-white",
                                diffItem.type === 'modify' && "bg-[#fa8c16] text-white"
                              )}>
                                {diffItem.type === 'add' ? '新增' : diffItem.type === 'delete' ? '删除' : '修改'}
                              </span>
                            </td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.parentName || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0]">
                              <span className="text-[#1890ff] cursor-pointer hover:underline">{diffItem.partNo}</span>
                            </td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.partName}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.specModel || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.material || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.surfaceTreatment || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.heatTreatment || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333] text-center">{diffItem.numerator}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333] text-center">{diffItem.denominator}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333] text-center">{diffItem.affectedQty || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.changeReason || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.erpVersion || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.revision || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.engineerRemark || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.purchaseStatus || '-'}</td>
                            <td className="px-2 py-2 border-b border-[#f0f0f0] text-[#333]">{diffItem.productionStatus || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-[#999]">
                    暂无变更明细
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="affected" className="mt-0 p-4">
              <div className="space-y-3">
                <div className="text-xs text-[#666] mb-2">
                  影响零部件 ({affectedItems.length}项)
                </div>
                {affectedItems.length > 0 ? (
                  affectedItems.map((affected) => (
                    <div key={affected.id} className="p-3 bg-[#fafbfc] rounded border border-[#e5e9ef]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-[#4a90d9]">{affected.partNo}</span>
                        <span className="text-[10px] text-[#999]">Rev.{affected.revision}</span>
                      </div>
                      <div className="text-xs text-[#333] mb-2">{affected.partName}</div>
                      {affected.changeContent && (
                        <div className="text-[10px] text-[#666] mb-1">
                          <span className="px-1.5 py-0.5 bg-[#e6f7ff] text-[#4a90d9] rounded">
                            {affected.changeContent}
                          </span>
                        </div>
                      )}
                      {(affected.beforeValue || affected.afterValue) && (
                        <div className="text-[10px] text-[#666] mt-2 p-2 bg-white rounded">
                          <span className="text-[#f5222d]">{affected.beforeValue || '-'}</span>
                          <ChevronRight className="inline h-3 w-3 mx-1" />
                          <span className="text-[#52c41a]">{affected.afterValue || '-'}</span>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-xs text-[#999]">
                    暂无受影响零部件
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="relation" className="mt-0">
              <RelationPanel item={item} onViewRelated={handleViewRelated} />
            </TabsContent>

            <TabsContent value="approval" className="mt-0 p-4">
              <div className="space-y-3">
                {approvalRecords.length > 0 ? (
                  approvalRecords.map((record, index) => (
                    <div key={record.id} className="relative pl-6">
                      <div className={cn(
                        "absolute left-0 top-1 w-4 h-4 rounded-full flex items-center justify-center",
                        record.action === 'approve' && "bg-[#52c41a]",
                        record.action === 'reject' && "bg-[#f5222d]",
                        record.action === 'return' && "bg-[#fa8c16]"
                      )}>
                        {record.action === 'approve' && <CheckCircle className="h-3 w-3 text-white" />}
                        {record.action === 'reject' && <X className="h-3 w-3 text-white" />}
                        {record.action === 'return' && <AlertCircle className="h-3 w-3 text-white" />}
                      </div>
                      {index < approvalRecords.length - 1 && (
                        <div className="absolute left-2 top-5 w-0.5 h-full bg-[#e5e9ef]" />
                      )}
                      <div className="pb-4">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-[#333]">{record.step}</span>
                          <span className="text-[10px] text-[#999]">{record.date}</span>
                        </div>
                        <div className="text-xs text-[#666] mb-1">{record.approver}</div>
                        <div className="text-xs text-[#999] bg-[#fafbfc] p-2 rounded">
                          <MessageSquare className="inline h-3 w-3 mr-1" />
                          {record.comment || '无备注'}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-xs text-[#999]">
                    暂无审批记录
                  </div>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        {/* 底部操作 */}
        <div className="px-4 py-3 border-t border-[#e5e9ef] bg-[#fafbfc]">
          <div className="flex items-center gap-2 flex-wrap">
            {availableActions.includes('submit') && (
              <Button 
                className="h-8 text-xs bg-[#4a90d9] hover:bg-[#357abd]"
                onClick={() => onApproval?.(item, 'submit')}
              >
                <Send className="h-3.5 w-3.5 mr-1" />
                提交审批
              </Button>
            )}
            {availableActions.includes('approve') && (
              <Button 
                className="h-8 text-xs bg-[#52c41a] hover:bg-[#389e0d]"
                onClick={() => onApproval?.(item, 'approve')}
              >
                <CheckCircle className="h-3.5 w-3.5 mr-1" />
                通过
              </Button>
            )}
            {availableActions.includes('reject') && (
              <Button 
                variant="outline"
                className="h-8 text-xs text-[#f5222d] border-[#f5222d] hover:bg-[#fff1f0]"
                onClick={() => onApproval?.(item, 'reject')}
              >
                <XCircle className="h-3.5 w-3.5 mr-1" />
                驳回
              </Button>
            )}
            {availableActions.includes('return') && (
              <Button 
                variant="outline"
                className="h-8 text-xs text-[#fa8c16] border-[#fa8c16] hover:bg-[#fff7e6]"
                onClick={() => onApproval?.(item, 'return')}
              >
                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                退回
              </Button>
            )}
            {availableActions.includes('implement') && (
              <Button 
                className="h-8 text-xs bg-[#13c2c2] hover:bg-[#08979c]"
                onClick={() => onApproval?.(item, 'implement')}
              >
                <Play className="h-3.5 w-3.5 mr-1" />
                开始实施
              </Button>
            )}
            {availableActions.includes('close') && (
              <Button 
                variant="outline"
                className="h-8 text-xs"
                onClick={() => onApproval?.(item, 'close')}
              >
                <Archive className="h-3.5 w-3.5 mr-1" />
                关闭
              </Button>
            )}
            {canConvert && (
              <Button 
                variant="outline" 
                className="h-8 text-xs border-[#4a90d9] text-[#4a90d9] hover:bg-[#e6f7ff]"
                onClick={() => setShowConvertDialog(true)}
              >
                <ArrowRightLeft className="h-3.5 w-3.5 mr-1" />
                转换
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 转换对话框 */}
      <ConvertDialog 
        open={showConvertDialog}
        onOpenChange={setShowConvertDialog}
        sourceItem={item}
        onConvert={handleConvert}
      />
    </>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="text-[#666]">{label}</span>
      <span className="text-[#333]">{value}</span>
    </div>
  )
}
