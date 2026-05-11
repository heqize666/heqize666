"use client"

import { useState } from "react"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { CheckCircle, XCircle, RotateCcw, Send, AlertTriangle } from "lucide-react"
import { type ChangeRequest, typeMap, statusMap } from "@/lib/change-types"
import { cn } from "@/lib/utils"

type ApprovalAction = 'submit' | 'approve' | 'reject' | 'return' | 'implement' | 'close'

interface ApprovalDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: ChangeRequest | null
  action: ApprovalAction
  onConfirm: (comment: string, approver: string) => void
}

const actionConfig: Record<ApprovalAction, {
  title: string
  description: string
  buttonText: string
  buttonColor: string
  icon: React.ReactNode
  requireComment: boolean
  showApprover: boolean
}> = {
  submit: {
    title: '提交审批',
    description: '确认提交此变更单进入审批流程？',
    buttonText: '确认提交',
    buttonColor: 'bg-[#4a90d9] hover:bg-[#357abd]',
    icon: <Send className="h-5 w-5 text-[#4a90d9]" />,
    requireComment: false,
    showApprover: false,
  },
  approve: {
    title: '审批通过',
    description: '确认审批通过此变更单？',
    buttonText: '确认通过',
    buttonColor: 'bg-[#52c41a] hover:bg-[#389e0d]',
    icon: <CheckCircle className="h-5 w-5 text-[#52c41a]" />,
    requireComment: false,
    showApprover: true,
  },
  reject: {
    title: '驳回变更',
    description: '确认驳回此变更单？驳回后需重新发起申请。',
    buttonText: '确认驳回',
    buttonColor: 'bg-[#f5222d] hover:bg-[#cf1322]',
    icon: <XCircle className="h-5 w-5 text-[#f5222d]" />,
    requireComment: true,
    showApprover: true,
  },
  return: {
    title: '退回修改',
    description: '确认退回此变更单？退回后申请人可修改后重新提交。',
    buttonText: '确认退回',
    buttonColor: 'bg-[#fa8c16] hover:bg-[#d46b08]',
    icon: <RotateCcw className="h-5 w-5 text-[#fa8c16]" />,
    requireComment: true,
    showApprover: true,
  },
  implement: {
    title: '开始实施',
    description: '确认开始实施此变更单？',
    buttonText: '确认实施',
    buttonColor: 'bg-[#13c2c2] hover:bg-[#08979c]',
    icon: <AlertTriangle className="h-5 w-5 text-[#13c2c2]" />,
    requireComment: false,
    showApprover: true,
  },
  close: {
    title: '关闭变更单',
    description: '确认关闭此变更单？关闭后不可再进行任何操作。',
    buttonText: '确认关闭',
    buttonColor: 'bg-[#8c8c8c] hover:bg-[#595959]',
    icon: <CheckCircle className="h-5 w-5 text-[#8c8c8c]" />,
    requireComment: false,
    showApprover: true,
  },
}

export function ApprovalDialog({ open, onOpenChange, item, action, onConfirm }: ApprovalDialogProps) {
  const [comment, setComment] = useState("")
  const [approver, setApprover] = useState("当前用户")
  
  if (!item) return null
  
  const config = actionConfig[action]
  const type = typeMap[item.changeType]
  const status = statusMap[item.status]

  const handleConfirm = () => {
    if (config.requireComment && !comment.trim()) {
      return
    }
    onConfirm(comment, approver)
    setComment("")
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            {config.icon}
            {config.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {config.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* 变更单信息 */}
          <div className="p-3 bg-[#f5f7fa] rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <span 
                className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                style={{ color: type.color, backgroundColor: `${type.color}15` }}
              >
                {type.label}
              </span>
              <span className="text-xs font-medium text-[#333]">{item.changeNo}</span>
              <span 
                className="px-1.5 py-0.5 rounded text-[10px] ml-auto"
                style={{ color: status.color, backgroundColor: status.bgColor }}
              >
                {status.label}
              </span>
            </div>
            <div className="text-xs text-[#333]">{item.title}</div>
            <div className="text-[10px] text-[#666] mt-1">当前节点: {item.currentStep}</div>
          </div>

          {/* 审批人 */}
          {config.showApprover && (
            <div className="space-y-2">
              <Label className="text-xs">操作人</Label>
              <Input 
                value={approver}
                onChange={(e) => setApprover(e.target.value)}
                placeholder="请输入操作人姓名"
                className="h-9 text-xs"
              />
            </div>
          )}

          {/* 审批意见 */}
          <div className="space-y-2">
            <Label className="text-xs">
              {action === 'submit' ? '提交说明' : '审批意见'}
              {config.requireComment && <span className="text-red-500 ml-1">*</span>}
            </Label>
            <Textarea 
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={config.requireComment ? '请输入必填的审批意见...' : '请输入审批意见（选填）...'}
              className="text-xs h-24 resize-none"
            />
          </div>

          {/* 警告提示 */}
          {(action === 'reject' || action === 'close') && (
            <div className="flex items-start gap-2 p-2 bg-[#fff1f0] rounded text-xs text-[#f5222d]">
              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>
                {action === 'reject' 
                  ? '驳回后，此变更单将无法继续流转，申请人需重新发起新的变更申请。' 
                  : '关闭后，此变更单将归档，无法进行任何修改或审批操作。'
                }
              </span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            className="h-8 text-xs"
          >
            取消
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={config.requireComment && !comment.trim()}
            className={cn("h-8 text-xs text-white", config.buttonColor)}
          >
            {config.buttonText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
