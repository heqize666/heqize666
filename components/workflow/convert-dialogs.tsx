"use client"

import { useState } from "react"
import { X, ArrowRight, Users, Calendar, FileText, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import type { ChangeRequest } from "@/lib/change-types"
import type { WorkflowInstance } from "@/lib/workflow-store"

// ECR转ECN对话框
interface ECRToECNDialogProps {
  open: boolean
  onClose: () => void
  ecr: ChangeRequest
  workflow: WorkflowInstance
  onConfirm: (data: {
    ecnResponsible: string
    dueDate: string
    notificationScope: string[]
    approvers: string[]
    remark: string
  }) => void
}

export function ECRToECNDialog({ open, onClose, ecr, workflow, onConfirm }: ECRToECNDialogProps) {
  const [ecnResponsible, setEcnResponsible] = useState("")
  const [dueDate, setDueDate] = useState("")
  const [notificationScope, setNotificationScope] = useState<string[]>([])
  const [approvers, setApprovers] = useState<string[]>([])
  const [remark, setRemark] = useState("")

  const departments = ['研发部', '工艺部', '质量部', '采购部', '生产部', '仓储部']
  const users = ['李经理', '王总监', '张主管', '陈工程师', '刘经理', '赵主任']

  const handleSubmit = () => {
    if (!ecnResponsible || !dueDate) {
      alert('请填写必填信息')
      return
    }
    onConfirm({
      ecnResponsible,
      dueDate,
      notificationScope,
      approvers,
      remark
    })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="p-4 pb-2 border-b border-[#f0f0f0]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-[#fff7e6] flex items-center justify-center">
                <span className="text-xs font-bold text-[#fa8c16]">ECR</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8c8c8c]" />
              <div className="w-8 h-8 rounded bg-[#f9f0ff] flex items-center justify-center">
                <span className="text-xs font-bold text-[#722ed1]">ECN</span>
              </div>
            </div>
            <DialogTitle className="text-base">转换为工程变更通知 (ECN)</DialogTitle>
          </div>
        </DialogHeader>

        <div className="p-4 space-y-4">
          {/* 源ECR信息 */}
          <div className="bg-[#fafafa] rounded-lg p-3">
            <div className="text-xs font-medium text-[#8c8c8c] mb-2">源变更请求</div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-[#8c8c8c]">ECR编号：</span>
                <span className="text-[#1890ff]">{ecr.changeNo}</span>
              </div>
              <div>
                <span className="text-[#8c8c8c]">标题：</span>
                <span className="text-[#262626]">{ecr.title}</span>
              </div>
              <div>
                <span className="text-[#8c8c8c]">申请人：</span>
                <span className="text-[#262626]">{ecr.requestor}</span>
              </div>
              <div>
                <span className="text-[#8c8c8c]">优先级：</span>
                <Badge variant="outline" className={cn(
                  "text-xs h-5",
                  ecr.priority === 'high' && "border-[#fa8c16] text-[#fa8c16]",
                  ecr.priority === 'urgent' && "border-[#f5222d] text-[#f5222d]",
                  ecr.priority === 'medium' && "border-[#1890ff] text-[#1890ff]",
                  ecr.priority === 'low' && "border-[#8c8c8c] text-[#8c8c8c]"
                )}>
                  {ecr.priority === 'high' ? '高' : ecr.priority === 'urgent' ? '紧急' : ecr.priority === 'medium' ? '中' : '低'}
                </Badge>
              </div>
            </div>
          </div>

          {/* 变更明细 */}
          {workflow.diffItems.length > 0 && (
            <div className="border border-[#e8e8e8] rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#262626]">变更明细（将同步到ECN）</span>
                <Badge variant="outline" className="text-[10px]">{workflow.diffItems.length} 项</Badge>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {workflow.diffItems.map(item => (
                  <div key={item.id} className="flex items-center gap-2 text-xs bg-[#fafafa] rounded p-2">
                    <Badge variant="outline" className={cn(
                      "text-[10px] h-4",
                      item.type === 'add' && "border-[#52c41a] text-[#52c41a]",
                      item.type === 'delete' && "border-[#f5222d] text-[#f5222d]",
                      item.type === 'modify' && "border-[#faad14] text-[#faad14]"
                    )}>
                      {item.type === 'add' ? '新增' : item.type === 'delete' ? '删除' : '修改'}
                    </Badge>
                    <span className="text-[#1890ff] font-mono">{item.partNo}</span>
                    <span className="text-[#262626] flex-1 truncate">{item.partName}</span>
                    {item.beforeValue && item.afterValue && (
                      <span className="text-[#8c8c8c]">
                        {item.beforeValue} → {item.afterValue}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ECN信息填写 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs text-[#262626]">
                <span className="text-[#f5222d]">*</span> ECN责任人
              </Label>
              <Select value={ecnResponsible} onValueChange={setEcnResponsible}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="选择责任人" />
                </SelectTrigger>
                <SelectContent>
                  {users.map(user => (
                    <SelectItem key={user} value={user} className="text-xs">{user}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-xs text-[#262626]">
                <span className="text-[#f5222d]">*</span> 计划完成日期
              </Label>
              <Input 
                type="date" 
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* 通知范围 */}
          <div className="space-y-2">
            <Label className="text-xs text-[#262626]">通知范围（选择需要通知的部门）</Label>
            <div className="grid grid-cols-3 gap-2">
              {departments.map(dept => (
                <div key={dept} className="flex items-center gap-2">
                  <Checkbox 
                    id={dept}
                    checked={notificationScope.includes(dept)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setNotificationScope([...notificationScope, dept])
                      } else {
                        setNotificationScope(notificationScope.filter(d => d !== dept))
                      }
                    }}
                  />
                  <Label htmlFor={dept} className="text-xs text-[#595959]">{dept}</Label>
                </div>
              ))}
            </div>
          </div>

          {/* 审批人 */}
          <div className="space-y-2">
            <Label className="text-xs text-[#262626]">审批人员</Label>
            <div className="grid grid-cols-3 gap-2">
              {users.map(user => (
                <div key={user} className="flex items-center gap-2">
                  <Checkbox 
                    id={`approver-${user}`}
                    checked={approvers.includes(user)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setApprovers([...approvers, user])
                      } else {
                        setApprovers(approvers.filter(u => u !== user))
                      }
                    }}
                  />
                  <Label htmlFor={`approver-${user}`} className="text-xs text-[#595959]">{user}</Label>
                </div>
              ))}
            </div>
          </div>

          {/* 备注 */}
          <div className="space-y-2">
            <Label className="text-xs text-[#262626]">备注说明</Label>
            <Textarea 
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="请输入备注信息..."
              className="text-xs min-h-[60px] resize-none"
            />
          </div>

          {/* 提示 */}
          <div className="flex items-start gap-2 bg-[#e6f7ff] border border-[#91d5ff] rounded p-3">
            <AlertCircle className="w-4 h-4 text-[#1890ff] mt-0.5 shrink-0" />
            <div className="text-xs text-[#1890ff]">
              转换后，ECR将自动关闭，变更明细将同步到新建的ECN中。ECN需要完成审批后才能转换为ECO执行。
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-[#f0f0f0] bg-[#fafafa]">
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
            取消
          </Button>
          <Button size="sm" onClick={handleSubmit} className="text-xs bg-[#722ed1] hover:bg-[#531dab]">
            确认转换为ECN
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ECN审批并发布BOM对话框
interface ApproveECNDialogProps {
  open: boolean
  onClose: () => void
  ecn: ChangeRequest
  workflow: WorkflowInstance
  onConfirm: (data: {
    effectiveDate: string
    remark: string
  }) => void
}

export function ApproveECNDialog({ open, onClose, ecn, workflow, onConfirm }: ApproveECNDialogProps) {
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().split('T')[0])
  const [remark, setRemark] = useState("")

  const handleSubmit = () => {
    onConfirm({
      effectiveDate,
      remark
    })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-0">
        <DialogHeader className="p-4 pb-2 border-b border-[#f0f0f0]">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-[#f9f0ff] flex items-center justify-center">
                <span className="text-xs font-bold text-[#722ed1]">ECN</span>
              </div>
              <ArrowRight className="w-4 h-4 text-[#8c8c8c]" />
              <div className="w-8 h-8 rounded bg-[#e6f7ff] flex items-center justify-center">
                <span className="text-xs font-bold text-[#1890ff]">BOM</span>
              </div>
            </div>
            <DialogTitle className="text-base">审批ECN并发布BOM</DialogTitle>
          </div>
        </DialogHeader>

        <div className="p-4 space-y-4">
          {/* ECN信息 */}
          <div className="bg-[#fafafa] rounded-lg p-3">
            <div className="text-xs font-medium text-[#8c8c8c] mb-2">变更通知信息</div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-[#8c8c8c]">ECN编号：</span>
                <span className="text-[#1890ff]">{ecn.changeNo}</span>
              </div>
              <div>
                <span className="text-[#8c8c8c]">标题：</span>
                <span className="text-[#262626]">{ecn.title}</span>
              </div>
              <div>
                <span className="text-[#8c8c8c]">责任人：</span>
                <span className="text-[#262626]">{ecn.reviewer}</span>
              </div>
              <div>
                <span className="text-[#8c8c8c]">受影响零件：</span>
                <span className="text-[#262626]">{ecn.affectedParts.length} 个</span>
              </div>
            </div>
          </div>

          {/* 生效日期 */}
          <div className="space-y-2">
            <Label className="text-xs text-[#262626]">
              <span className="text-[#f5222d]">*</span> BOM生效日期
            </Label>
            <Input 
              type="date" 
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="h-8 text-xs"
            />
          </div>

          {/* 备注 */}
          <div className="space-y-2">
            <Label className="text-xs text-[#262626]">审批备注</Label>
            <Textarea 
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="请输入审批备注..."
              className="text-xs min-h-[60px] resize-none"
            />
          </div>

          {/* 将要执行的操作 */}
          <div className="bg-[#e6f7ff] border border-[#91d5ff] rounded p-3">
            <div className="text-xs font-medium text-[#1890ff] mb-2">审批通过后将执行以下操作：</div>
            <ul className="text-xs text-[#1890ff] space-y-1 list-disc list-inside">
              <li>关闭ECN变更通知</li>
              <li>发布关联的EBOM</li>
              <li>更新BOM版本号</li>
              <li>完成整个变更流程</li>
            </ul>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-[#f0f0f0] bg-[#fafafa]">
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
            取消
          </Button>
          <Button 
            size="sm" 
            onClick={handleSubmit} 
            className="text-xs bg-[#52c41a] hover:bg-[#389e0d]"
          >
            审批通过并发布BOM
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ==================== 驳回对话框 ====================

interface RejectDialogProps {
  open: boolean
  onClose: () => void
  workflow: WorkflowInstance
  onConfirm: (data: {
    approver: string
    reason: string
  }) => void
}

export function RejectDialog({ open, onClose, workflow, onConfirm }: RejectDialogProps) {
  const [approver, setApprover] = useState('admin')
  const [reason, setReason] = useState('')
  
  const currentNode = workflow.nodes.find(n => n.status === 'in_progress')
  const users = ['admin', '李经理', '王总监', '张主管', '陈工程师']
  
  const handleSubmit = () => {
    if (!reason) {
      alert('请填写驳回原因')
      return
    }
    onConfirm({ approver, reason })
  }
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 gap-0">
        <DialogHeader className="px-4 py-3 border-b border-[#f0f0f0] bg-[#fff1f0]">
          <DialogTitle className="text-base font-medium text-[#f5222d] flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            驳回 {currentNode?.name || '当前节点'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-4 space-y-4">
          <div className="space-y-2">
            <Label className="text-xs text-[#262626]">驳回人</Label>
            <Select value={approver} onValueChange={setApprover}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {users.map(user => (
                  <SelectItem key={user} value={user} className="text-xs">{user}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label className="text-xs text-[#262626]">
              <span className="text-[#f5222d]">*</span> 驳回原因
            </Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="请详细说明驳回原因..."
              className="text-xs min-h-[100px] resize-none"
            />
          </div>
          
          <div className="flex items-start gap-2 bg-[#fff1f0] border border-[#ffa39e] rounded p-3">
            <AlertCircle className="w-4 h-4 text-[#f5222d] mt-0.5 shrink-0" />
            <div className="text-xs text-[#f5222d]">
              驳回后整个变更流程将被取消，如需继续变更请重新发起申请。
            </div>
          </div>
        </div>
        
        <div className="flex justify-end gap-2 p-4 border-t border-[#f0f0f0] bg-[#fafafa]">
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
            取消
          </Button>
          <Button 
            size="sm"
            onClick={handleSubmit} 
            className="text-xs bg-[#f5222d] hover:bg-[#cf1322] text-white"
          >
            确认驳回
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
