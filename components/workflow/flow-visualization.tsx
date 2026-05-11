"use client"

import { useState } from "react"
import { 
  FileText, 
  GitPullRequest, 
  Bell, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  User
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { WorkflowInstance, WorkflowNode, WorkflowNodeStatus, WorkflowPhase } from "@/lib/workflow-store"

interface FlowVisualizationProps {
  workflow: WorkflowInstance
  onNodeClick?: (node: WorkflowNode) => void
  onApproveECR?: () => void    // ECR审批通过 -> 生成ECN
  onApproveECN?: () => void    // ECN审批通过 -> 发布BOM
  onReject?: () => void        // 驳回
}

// 阶段标签
const phaseLabels: Record<WorkflowPhase, string> = {
  issue_created: '问题已创建',
  ecr_draft: 'ECR起草中',
  ecr_review: 'ECR审批中',
  ecn_draft: 'ECN起草中',
  ecn_review: 'ECN审批中',
  bom_release: 'BOM发布中',
  completed: '已完成',
  cancelled: '已取消',
}

const nodeTypeConfig: Record<string, { label: string; fullName: string; icon: typeof FileText; color: string; bgColor: string }> = {
  issue: {
    label: '问题单',
    fullName: '问题单',
    icon: AlertCircle,
    color: '#f5222d',
    bgColor: '#fff1f0'
  },
  ebom: { 
    label: 'EBOM', 
    fullName: 'BOM发布',
    icon: FileText, 
    color: '#1890ff',
    bgColor: '#e6f7ff'
  },
  ecr: { 
    label: 'ECR', 
    fullName: '工程变更请求',
    icon: GitPullRequest, 
    color: '#fa8c16',
    bgColor: '#fff7e6'
  },
  ecn: { 
    label: 'ECN', 
    fullName: '工程变更通知',
    icon: Bell, 
    color: '#722ed1',
    bgColor: '#f9f0ff'
  },
}

const statusConfig: Record<WorkflowNodeStatus, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: '待处理', color: '#8c8c8c', icon: Clock },
  in_progress: { label: '进行中', color: '#1890ff', icon: Clock },
  completed: { label: '已完成', color: '#52c41a', icon: CheckCircle2 },
  skipped: { label: '已跳过', color: '#faad14', icon: AlertCircle },
  rejected: { label: '已驳回', color: '#f5222d', icon: AlertCircle },
}

export function FlowVisualization({ 
  workflow, 
  onNodeClick,
  onApproveECR,
  onApproveECN,
  onReject
}: FlowVisualizationProps) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())

  const toggleNodeExpand = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes)
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId)
    } else {
      newExpanded.add(nodeId)
    }
    setExpandedNodes(newExpanded)
  }

  const getCurrentStepIndex = () => {
    return workflow.nodes.findIndex(n => n.status === 'in_progress')
  }

  const currentStepIndex = getCurrentStepIndex()

  return (
    <Card className="border-[#e8e8e8]">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-[#262626]">
            业务流程追踪
          </CardTitle>
          <Badge 
            variant="outline"
            className={cn(
              "text-xs",
              workflow.status === 'active' && "border-[#1890ff] text-[#1890ff] bg-[#e6f7ff]",
              workflow.status === 'completed' && "border-[#52c41a] text-[#52c41a] bg-[#f6ffed]",
              workflow.status === 'cancelled' && "border-[#f5222d] text-[#f5222d] bg-[#fff1f0]"
            )}
          >
            {workflow.status === 'active' ? '进行中' : workflow.status === 'completed' ? '已完成' : '已取消'}
          </Badge>
        </div>
        <p className="text-xs text-[#8c8c8c] mt-1">{workflow.title}</p>
      </CardHeader>
      <CardContent>
        {/* 流程图 */}
        <div className="flex items-center justify-between mb-6 py-4 px-2 bg-[#fafafa] rounded-lg overflow-x-auto">
          {workflow.nodes.map((node, index) => {
            const config = nodeTypeConfig[node.type]
            const status = statusConfig[node.status]
            const Icon = config.icon
            const isActive = node.status === 'in_progress'
            const isCompleted = node.status === 'completed'
            const isPending = node.status === 'pending'
            
            return (
              <div key={node.id} className="flex items-center">
                {/* 节点 */}
                <div 
                  className={cn(
                    "flex flex-col items-center cursor-pointer transition-all",
                    isActive && "scale-110"
                  )}
                  onClick={() => onNodeClick?.(node)}
                >
                  <div 
                    className={cn(
                      "w-14 h-14 rounded-full flex items-center justify-center border-2 transition-all",
                      isActive && "ring-4 ring-opacity-30",
                      isCompleted && "border-[#52c41a] bg-[#f6ffed]",
                      isActive && "border-[#1890ff] bg-[#e6f7ff] ring-[#1890ff]",
                      isPending && "border-[#d9d9d9] bg-[#fafafa]",
                      node.status === 'rejected' && "border-[#f5222d] bg-[#fff1f0]"
                    )}
                  >
                    <Icon 
                      className={cn(
                        "w-6 h-6",
                        isCompleted && "text-[#52c41a]",
                        isActive && "text-[#1890ff]",
                        isPending && "text-[#8c8c8c]",
                        node.status === 'rejected' && "text-[#f5222d]"
                      )}
                    />
                  </div>
                  <span 
                    className={cn(
                      "text-xs font-medium mt-2",
                      isActive ? "text-[#1890ff]" : isCompleted ? "text-[#52c41a]" : "text-[#8c8c8c]"
                    )}
                  >
                    {config.label}
                  </span>
                  {node.refNo && (
                    <span className="text-[10px] text-[#8c8c8c] mt-0.5">{node.refNo}</span>
                  )}
                  <span 
                    className={cn(
                      "text-[10px] mt-1 px-1.5 py-0.5 rounded",
                      isCompleted && "bg-[#f6ffed] text-[#52c41a]",
                      isActive && "bg-[#e6f7ff] text-[#1890ff]",
                      isPending && "bg-[#fafafa] text-[#8c8c8c]",
                      node.status === 'rejected' && "bg-[#fff1f0] text-[#f5222d]"
                    )}
                  >
                    {status.label}
                  </span>
                </div>
                
                {/* 连接线 */}
                {index < workflow.nodes.length - 1 && (
                  <div className="flex items-center mx-4">
                    <div 
                      className={cn(
                        "w-16 h-0.5 transition-all",
                        index < currentStepIndex ? "bg-[#52c41a]" : "bg-[#d9d9d9]"
                      )}
                    />
                    <ArrowRight 
                      className={cn(
                        "w-4 h-4 -ml-1",
                        index < currentStepIndex ? "text-[#52c41a]" : "text-[#d9d9d9]"
                      )}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* 节点详情列表 */}
        <div className="space-y-2">
          {workflow.nodes.map((node, index) => {
            const config = nodeTypeConfig[node.type]
            const status = statusConfig[node.status]
            const Icon = config.icon
            const isExpanded = expandedNodes.has(node.id)
            const isActive = node.status === 'in_progress'
            
            // 判断是否可以进行审批/转换操作
            // ECR进行中且有关联单号时，可以审批通过生成ECN
            const canApproveECR = node.type === 'ecr' && 
              node.status === 'in_progress' && 
              node.refId &&
              workflow.nodes.find(n => n.type === 'ecn')?.status === 'pending'
            // ECN进行中且有关联单号时，可以审批通过并发布BOM
            const canApproveECN = node.type === 'ecn' && 
              node.status === 'in_progress' && 
              node.refId &&
              workflow.nodes.find(n => n.type === 'ebom')?.status === 'pending'
            
            return (
              <div 
                key={node.id}
                className={cn(
                  "border rounded-lg overflow-hidden transition-all",
                  isActive ? "border-[#1890ff] bg-[#e6f7ff]/30" : "border-[#e8e8e8]"
                )}
              >
                <div 
                  className="flex items-center justify-between p-3 cursor-pointer hover:bg-[#fafafa]"
                  onClick={() => toggleNodeExpand(node.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      {isExpanded ? (
                        <ChevronDown className="w-4 h-4 text-[#8c8c8c]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[#8c8c8c]" />
                      )}
                      <div 
                        className="w-8 h-8 rounded flex items-center justify-center"
                        style={{ backgroundColor: config.bgColor }}
                      >
                        <Icon className="w-4 h-4" style={{ color: config.color }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#262626]">
                          {config.fullName}
                        </span>
                        <Badge 
                          variant="outline" 
                          className="text-[10px] h-4"
                          style={{ 
                            borderColor: status.color, 
                            color: status.color,
                            backgroundColor: `${status.color}10`
                          }}
                        >
                          {status.label}
                        </Badge>
                      </div>
                      {node.refNo && (
                        <span className="text-xs text-[#1890ff]">{node.refNo}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {node.operator && (
                      <div className="flex items-center gap-1 text-xs text-[#8c8c8c]">
                        <User className="w-3 h-3" />
                        {node.operator}
                      </div>
                    )}
                    {node.refNo && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation()
                          onNodeClick?.(node)
                        }}
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#1890ff]" />
                      </Button>
                    )}
                  </div>
                </div>
                
                {isExpanded && (
                  <div className="px-3 pb-3 border-t border-[#f0f0f0]">
                    <div className="pt-3 space-y-2">
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-[#8c8c8c]">创建日期：</span>
                          <span className="text-[#262626]">{node.createDate || '-'}</span>
                        </div>
                        <div>
                          <span className="text-[#8c8c8c]">完成日期：</span>
                          <span className="text-[#262626]">{node.completeDate || '-'}</span>
                        </div>
                        <div>
                          <span className="text-[#8c8c8c]">处理人：</span>
                          <span className="text-[#262626]">{node.operator || '-'}</span>
                        </div>
                        <div>
                          <span className="text-[#8c8c8c]">关联单号：</span>
                          <span className="text-[#1890ff]">{node.refNo || '-'}</span>
                        </div>
                      </div>
                      
                      {/* 审批操作按钮 */}
                      {(canApproveECR || canApproveECN) && (
                        <div className="flex gap-2 pt-2 mt-2 border-t border-[#f0f0f0]">
                          {onReject && (
                            <Button 
                              variant="outline"
                              size="sm" 
                              className="h-7 text-xs text-[#f5222d] border-[#f5222d] hover:bg-[#fff1f0]"
                              onClick={(e) => {
                                e.stopPropagation()
                                onReject?.()
                              }}
                            >
                              驳回
                            </Button>
                          )}
                          {canApproveECR && (
                            <Button 
                              size="sm" 
                              className="h-7 text-xs bg-[#722ed1] hover:bg-[#531dab]"
                              onClick={(e) => {
                                e.stopPropagation()
                                onApproveECR?.()
                              }}
                            >
                              审批通过 → 生成ECN
                            </Button>
                          )}
                          {canApproveECN && (
                            <Button 
                              size="sm" 
                              className="h-7 text-xs bg-[#52c41a] hover:bg-[#389e0d]"
                              onClick={(e) => {
                                e.stopPropagation()
                                onApproveECN?.()
                              }}
                            >
                              审批通过 → 发布BOM
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* 变更明细汇总 */}
        {workflow.diffItems.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#f0f0f0]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#262626]">变更明细汇总</span>
              <Badge variant="outline" className="text-[10px]">
                {workflow.diffItems.length} 项
              </Badge>
            </div>
            <div className="bg-[#fafafa] rounded p-2 space-y-1">
              {workflow.diffItems.slice(0, 3).map(item => (
                <div key={item.id} className="flex items-center gap-2 text-xs">
                  <Badge 
                    variant="outline" 
                    className={cn(
                      "text-[10px] h-4",
                      item.type === 'add' && "border-[#52c41a] text-[#52c41a] bg-[#f6ffed]",
                      item.type === 'delete' && "border-[#f5222d] text-[#f5222d] bg-[#fff1f0]",
                      item.type === 'modify' && "border-[#faad14] text-[#faad14] bg-[#fffbe6]"
                    )}
                  >
                    {item.type === 'add' ? '新增' : item.type === 'delete' ? '删除' : '修改'}
                  </Badge>
                  <span className="text-[#1890ff]">{item.partNo}</span>
                  <span className="text-[#262626] truncate">{item.partName}</span>
                </div>
              ))}
              {workflow.diffItems.length > 3 && (
                <div className="text-[10px] text-[#8c8c8c] text-center pt-1">
                  还有 {workflow.diffItems.length - 3} 项...
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
