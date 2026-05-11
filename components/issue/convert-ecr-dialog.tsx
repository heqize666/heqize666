"use client"

import { useState } from "react"
import { GitBranch, AlertCircle, FileText, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { 
  type Issue,
  issueStatusMap,
  issueSeverityMap,
} from "@/lib/issue-types"
import { type ChangeCategory, type ChangePriority, categoryMap, priorityMap } from "@/lib/change-types"

interface ConvertToECRDialogProps {
  open: boolean
  onClose: () => void
  issue: Issue
  onConvert: (data: {
    title: string
    description: string
    category: ChangeCategory
    priority: ChangePriority
    requestor: string
    department: string
    dueDate: string
  }) => void
}

export function ConvertToECRDialog({ open, onClose, issue, onConvert }: ConvertToECRDialogProps) {
  const [title, setTitle] = useState(`[问题驱动] ${issue.title}`)
  const [description, setDescription] = useState(
    `问题来源: ${issue.issueNo}\n问题描述: ${issue.description}\n根因分析: ${issue.rootCause || '待分析'}`
  )
  const [category, setCategory] = useState<ChangeCategory>('quality')
  const [priority, setPriority] = useState<ChangePriority>(
    issue.severity === 'critical' ? 'urgent' : 
    issue.severity === 'major' ? 'high' : 
    issue.severity === 'minor' ? 'medium' : 'low'
  )
  const [requestor, setRequestor] = useState(issue.assignee || issue.reporter)
  const [department, setDepartment] = useState(issue.assigneeDept || issue.reporterDept)
  const [dueDate, setDueDate] = useState(issue.dueDate)
  
  const severityInfo = issueSeverityMap[issue.severity]
  const statusInfo = issueStatusMap[issue.status]
  
  const handleSubmit = () => {
    if (!title) {
      alert("请填写变更标题")
      return
    }
    
    onConvert({
      title,
      description,
      category,
      priority,
      requestor,
      department,
      dueDate,
    })
    onClose()
  }
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 gap-0">
        <DialogHeader className="px-4 py-3 border-b border-[#f0f0f0] bg-gradient-to-r from-[#fff7e6] to-[#fff1f0]">
          <DialogTitle className="text-base font-medium flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-[#fa8c16]" />
            问题转ECR变更请求
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* 问题单信息 */}
          <div className="bg-[#fafafa] border border-[#e8e8e8] rounded p-3">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-4 w-4 text-[#8c8c8c]" />
              <span className="text-xs text-[#8c8c8c]">来源问题单</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-[#1890ff]">{issue.issueNo}</span>
              <span 
                className="px-1.5 py-0.5 rounded text-[10px]"
                style={{ color: severityInfo.color, backgroundColor: severityInfo.bgColor }}
              >
                {severityInfo.label}
              </span>
              <span 
                className="px-1.5 py-0.5 rounded text-[10px]"
                style={{ color: statusInfo.color, backgroundColor: statusInfo.bgColor }}
              >
                {statusInfo.label}
              </span>
            </div>
            <div className="text-xs text-[#666] mt-2 line-clamp-2">{issue.title}</div>
            
            {/* 受影响零部件 */}
            <div className="mt-2 pt-2 border-t border-[#e8e8e8]">
              <div className="text-xs text-[#8c8c8c] mb-1">将关联以下零部件:</div>
              <div className="flex flex-wrap gap-1">
                {issue.affectedParts.map((part, i) => (
                  <span key={i} className="px-1.5 py-0.5 bg-[#e6f7ff] rounded text-xs text-[#1890ff]">
                    {part}
                  </span>
                ))}
              </div>
            </div>
          </div>
          
          {/* 转换箭头 */}
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-2 px-4 py-2 bg-[#f6ffed] border border-[#b7eb8f] rounded">
              <span className="text-xs text-[#52c41a]">问题单</span>
              <ArrowRight className="h-4 w-4 text-[#52c41a]" />
              <span className="text-xs text-[#52c41a] font-medium">ECR变更请求</span>
            </div>
          </div>
          
          {/* ECR信息 */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">
                <span className="text-[#f5222d]">*</span> 变更标题
              </Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs">变更描述</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-xs min-h-[80px] resize-none"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">变更类型</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as ChangeCategory)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoryMap).map(([key, label]) => (
                      <SelectItem key={key} value={key} className="text-xs">{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-1.5">
                <Label className="text-xs">优先级</Label>
                <Select value={priority} onValueChange={(v) => setPriority(v as ChangePriority)}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(priorityMap).map(([key, val]) => (
                      <SelectItem key={key} value={key} className="text-xs">{val.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">申请人</Label>
                <Input
                  value={requestor}
                  onChange={(e) => setRequestor(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
              
              <div className="space-y-1.5">
                <Label className="text-xs">申请部门</Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="质量部" className="text-xs">质量部</SelectItem>
                    <SelectItem value="生产部" className="text-xs">生产部</SelectItem>
                    <SelectItem value="研发部" className="text-xs">研发部</SelectItem>
                    <SelectItem value="工艺部" className="text-xs">工艺部</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-1.5">
                <Label className="text-xs">期望完成日期</Label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>
          </div>
          
          {/* 提示信息 */}
          <div className="flex items-start gap-2 p-3 bg-[#e6f7ff] border border-[#91d5ff] rounded">
            <AlertCircle className="h-4 w-4 text-[#1890ff] mt-0.5 shrink-0" />
            <div className="text-xs text-[#1890ff]">
              转为ECR后，系统将自动创建工作流实例，您可以继续完成ECR审批、ECN发布、ECO执行等流程，最终完成BOM变更发布。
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
            className="text-xs bg-[#fa8c16] hover:bg-[#d46b08]"
          >
            <GitBranch className="h-3.5 w-3.5 mr-1" />
            确认转为ECR
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
