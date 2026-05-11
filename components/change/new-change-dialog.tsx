"use client"

import { useState, useEffect } from "react"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  type ChangeRequest, 
  type ChangeType,
  type ChangeCategory,
  type ChangePriority,
  typeMap, 
  categoryMap,
  priorityMap 
} from "@/lib/change-types"
import { cn } from "@/lib/utils"

interface NewChangeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultType?: ChangeType
  onSubmit?: (data: Partial<ChangeRequest>) => void
  initialData?: Partial<ChangeRequest>
}

export function NewChangeDialog({ 
  open, 
  onOpenChange, 
  defaultType = 'ECR',
  onSubmit,
  initialData
}: NewChangeDialogProps) {
  const isEditMode = !!initialData

  const [formData, setFormData] = useState<{
    changeType: ChangeType
    title: string
    description: string
    category: ChangeCategory
    priority: ChangePriority
    dueDate: string
  }>({
    changeType: defaultType,
    title: '',
    description: '',
    category: 'design',
    priority: 'medium',
    dueDate: ''
  })

  // 打开时回填已有数据（编辑模式）
  useEffect(() => {
    if (open && initialData) {
      setFormData({
        changeType: initialData.changeType || defaultType,
        title: initialData.title || '',
        description: initialData.description || '',
        category: initialData.category || 'design',
        priority: initialData.priority || 'medium',
        dueDate: initialData.dueDate || '',
      })
    } else if (open && !initialData) {
      setFormData(prev => ({ ...prev, changeType: defaultType }))
    }
  }, [open, initialData, defaultType])

  // 当默认类型变化时更新（新建模式）
  useEffect(() => {
    if (!initialData) {
      setFormData(prev => ({ ...prev, changeType: defaultType }))
    }
  }, [defaultType, initialData])

  // 重置表单
  const resetForm = () => {
    setFormData({
      changeType: defaultType,
      title: '',
      description: '',
      category: 'design',
      priority: 'medium',
      dueDate: ''
    })
  }

  const handleSubmit = () => {
    if (!formData.title.trim()) return
    
    onSubmit?.({
      ...formData,
      affectedParts: 0
    })
    resetForm()
  }

  const handleClose = () => {
    onOpenChange(false)
    resetForm()
  }

  const currentType = typeMap[formData.changeType]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: currentType.color }} 
            />
            {isEditMode ? `编辑 ${currentType.fullName}` : `新建 ${currentType.fullName}`}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 变更类型 */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#333]">变更类型</label>
            <div className="flex gap-2">
              {(Object.keys(typeMap) as ChangeType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => setFormData(prev => ({ ...prev, changeType: type }))}
                  className={cn(
                    "px-3 py-1.5 rounded text-xs border transition-colors",
                    formData.changeType === type
                      ? "border-[#4a90d9] bg-[#e6f7ff] text-[#4a90d9]"
                      : "border-[#d9d9d9] text-[#666] hover:border-[#4a90d9] hover:text-[#4a90d9]"
                  )}
                >
                  <span 
                    className="inline-block w-2 h-2 rounded-full mr-1.5"
                    style={{ backgroundColor: typeMap[type].color }}
                  />
                  {typeMap[type].label}
                </button>
              ))}
            </div>
          </div>

          {/* 变更标题 */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#333]">
              变更标题 <span className="text-[#f5222d]">*</span>
            </label>
            <Input
              placeholder="请输入变更标题"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              className="h-9 text-sm"
            />
          </div>

          {/* 变更描述 */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-[#333]">变更描述</label>
            <Textarea
              placeholder="请输入变更详细描述"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="min-h-[80px] text-sm resize-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            {/* 变更分类 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#333]">变更分类</label>
              <Select 
                value={formData.category} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, category: v as ChangeCategory }))}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(categoryMap) as ChangeCategory[]).map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {categoryMap[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 优先级 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#333]">优先级</label>
              <Select 
                value={formData.priority} 
                onValueChange={(v) => setFormData(prev => ({ ...prev, priority: v as ChangePriority }))}
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(priorityMap) as ChangePriority[]).map((p) => (
                    <SelectItem key={p} value={p}>
                      <span className="flex items-center gap-1.5">
                        <span 
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: priorityMap[p].color }}
                        />
                        {priorityMap[p].label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 要求完成日期 */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-[#333]">要求完成</label>
              <Input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                className="h-9 text-sm"
              />
            </div>
          </div>

          {/* 流程说明 */}
          <div className="p-3 bg-[#fafbfc] border border-[#e5e9ef] rounded">
            <div className="text-xs text-[#666] mb-2">
              {currentType.label} 审批流程:
            </div>
            <div className="flex items-center gap-1 text-[10px] text-[#999]">
              <span className="px-2 py-0.5 bg-[#e6f7ff] text-[#4a90d9] rounded">创建</span>
              <span>→</span>
              <span className="px-2 py-0.5 bg-white border rounded">提交</span>
              <span>→</span>
              <span className="px-2 py-0.5 bg-white border rounded">审核</span>
              <span>→</span>
              <span className="px-2 py-0.5 bg-white border rounded">批准</span>
              <span>→</span>
              <span className="px-2 py-0.5 bg-[#f6ffed] text-[#52c41a] rounded">完成</span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} className="text-sm">
            取消
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={!formData.title.trim()}
            className="bg-[#4a90d9] hover:bg-[#357abd] text-sm"
          >
            {isEditMode ? `保存修改` : `创建${currentType.label}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
