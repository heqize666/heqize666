"use client"

import { useState, useEffect } from "react"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
  DialogDescription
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
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, X, Search, AlertCircle, CheckCircle2 } from "lucide-react"
import { 
  type ChangeType, 
  type ChangeCategory,
  type ChangePriority,
  typeMap, 
  categoryMap,
  priorityMap
} from "@/lib/change-types"

interface CreateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultType?: ChangeType
  onCreate: (data: CreateChangeData) => void
}

export interface CreateChangeData {
  changeType: ChangeType
  title: string
  description: string
  category: ChangeCategory
  priority: ChangePriority
  dueDate: string
  affectedParts: { partNo: string; partName: string; changeContent: string; beforeValue: string; afterValue: string }[]
  requestor: string
  department: string
}

// 模拟零部件库
const partLibrary = [
  { id: "1302002375", name: "汇流板", revision: "A" },
  { id: "1302002374", name: "配电板", revision: "B" },
  { id: "1302002373", name: "风扇门", revision: "A" },
  { id: "1302002372", name: "下机架顶封板2", revision: "A" },
  { id: "1302002371", name: "支撑钣金", revision: "C" },
  { id: "1302002370", name: "门", revision: "A" },
  { id: "1402000821", name: "SMC气源模组-300系列", revision: "A" },
  { id: "1402000820", name: "分气模块", revision: "B" },
]

// 部门列表
const departments = ["研发部", "工艺部", "结构部", "设计部", "质量部", "生产部"]

// 变更类型说明
const typeDescriptions: Record<ChangeType, { flow: string; usage: string }> = {
  ECR: { 
    flow: "ECR → ECN → ECO", 
    usage: "用于提出变更请求，需经评估后转换为ECN或ECO执行" 
  },
  ECN: { 
    flow: "ECN → ECO", 
    usage: "用于正式通知变更内容，批准后可转换为ECO实施" 
  },
  ECO: { 
    flow: "ECO → 实施", 
    usage: "用于执行变更，包含详细实施计划和验证要求" 
  },
  DCN: { 
    flow: "DCN → ECN", 
    usage: "用于设计阶段的变更通知，可转换为ECN正式发布" 
  },
}

export function CreateDialog({ open, onOpenChange, defaultType = "ECN", onCreate }: CreateDialogProps) {
  const [activeTab, setActiveTab] = useState("basic")
  const [changeType, setChangeType] = useState<ChangeType>(defaultType)
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState<ChangeCategory>("design")
  const [priority, setPriority] = useState<ChangePriority>("medium")
  const [dueDate, setDueDate] = useState("")
  const [requestor, setRequestor] = useState("")
  const [department, setDepartment] = useState("")
  const [affectedParts, setAffectedParts] = useState<{ partNo: string; partName: string; changeContent: string; beforeValue: string; afterValue: string }[]>([])
  const [partSearch, setPartSearch] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})

  // 当对话框打开时重置类型
  useEffect(() => {
    if (open) {
      setChangeType(defaultType)
    }
  }, [open, defaultType])

  // 过滤可用零部件
  const availableParts = partLibrary.filter(p => 
    !affectedParts.some(ap => ap.partNo === p.id) && 
    (p.id.includes(partSearch) || p.name.includes(partSearch))
  )

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!title.trim()) newErrors.title = "请输入变更标题"
    if (!requestor.trim()) newErrors.requestor = "请输入申请人"
    if (!department) newErrors.department = "请选择部门"
    if (!dueDate) newErrors.dueDate = "请选择要求完成日期"
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleCreate = (continueCreate = false) => {
    if (!validate()) {
      setActiveTab("basic")
      return
    }
    
    onCreate({
      changeType,
      title,
      description,
      category,
      priority,
      dueDate,
      affectedParts,
      requestor,
      department,
    })
    
    if (!continueCreate) {
      resetForm()
      onOpenChange(false)
    } else {
      // 保留部分信息继续创建
      setTitle("")
      setDescription("")
      setAffectedParts([])
      setActiveTab("basic")
    }
  }

  const resetForm = () => {
    setTitle("")
    setDescription("")
    setCategory("design")
    setPriority("medium")
    setDueDate("")
    setRequestor("")
    setDepartment("")
    setAffectedParts([])
    setPartSearch("")
    setActiveTab("basic")
    setErrors({})
  }

  const addPart = (part: typeof partLibrary[0]) => {
    setAffectedParts([...affectedParts, { 
      partNo: part.id, 
      partName: part.name, 
      changeContent: "", 
      beforeValue: "", 
      afterValue: "" 
    }])
    setPartSearch("")
  }

  const removePart = (partNo: string) => {
    setAffectedParts(affectedParts.filter(p => p.partNo !== partNo))
  }

  const updatePart = (partNo: string, field: string, value: string) => {
    setAffectedParts(affectedParts.map(p => 
      p.partNo === partNo ? { ...p, [field]: value } : p
    ))
  }

  return (
    <Dialog open={open} onOpenChange={(open) => { onOpenChange(open); if (!open) resetForm(); }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-base flex items-center gap-2">
            新建变更单
            <span 
              className="px-2 py-0.5 rounded text-xs font-medium"
              style={{ color: typeMap[changeType].color, backgroundColor: `${typeMap[changeType].color}15` }}
            >
              {typeMap[changeType].label}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            创建新的{typeMap[changeType].fullName}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="w-full justify-start h-9 bg-transparent border-b rounded-none px-0">
            <TabsTrigger 
              value="basic" 
              className="text-xs data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
            >
              基本信息
            </TabsTrigger>
            <TabsTrigger 
              value="affected" 
              className="text-xs data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
            >
              影响范围 {affectedParts.length > 0 && `(${affectedParts.length})`}
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto py-4">
            <TabsContent value="basic" className="mt-0 space-y-4">
              {/* 变更类型选择 */}
              <div className="space-y-2">
                <Label className="text-xs">变更类型 *</Label>
                <div className="grid grid-cols-4 gap-2">
                  {(Object.keys(typeMap) as ChangeType[]).map((type) => (
                    <button
                      key={type}
                      onClick={() => setChangeType(type)}
                      className={`p-3 rounded-lg border-2 transition-all text-center ${
                        changeType === type 
                          ? 'border-[#4a90d9] bg-[#e6f7ff]' 
                          : 'border-[#e5e9ef] hover:border-[#4a90d9] hover:bg-[#fafbfc]'
                      }`}
                    >
                      <span 
                        className="inline-block px-2 py-0.5 rounded text-xs font-medium mb-1"
                        style={{ 
                          color: typeMap[type].color, 
                          backgroundColor: `${typeMap[type].color}15` 
                        }}
                      >
                        {typeMap[type].label}
                      </span>
                      <div className="text-[10px] text-[#666]">{typeMap[type].fullName}</div>
                    </button>
                  ))}
                </div>
                {/* 类型说明 */}
                <div className="flex items-start gap-2 p-2 bg-[#f5f7fa] rounded text-[10px] text-[#666]">
                  <AlertCircle className="h-3.5 w-3.5 text-[#4a90d9] mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-medium text-[#333] mb-0.5">流程: {typeDescriptions[changeType].flow}</div>
                    <div>{typeDescriptions[changeType].usage}</div>
                  </div>
                </div>
              </div>

              {/* 变更标题 */}
              <div className="space-y-2">
                <Label className="text-xs">变更标题 *</Label>
                <Input 
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); setErrors({ ...errors, title: "" }); }}
                  placeholder="请输入变更标题，简明扼要描述变更内容"
                  className={`h-9 text-xs ${errors.title ? 'border-red-500' : ''}`}
                />
                {errors.title && <span className="text-[10px] text-red-500">{errors.title}</span>}
              </div>

              {/* 申请人和部门 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">申请人 *</Label>
                  <Input 
                    value={requestor}
                    onChange={(e) => { setRequestor(e.target.value); setErrors({ ...errors, requestor: "" }); }}
                    placeholder="请输入申请人姓名"
                    className={`h-9 text-xs ${errors.requestor ? 'border-red-500' : ''}`}
                  />
                  {errors.requestor && <span className="text-[10px] text-red-500">{errors.requestor}</span>}
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">申请部门 *</Label>
                  <Select value={department} onValueChange={(v) => { setDepartment(v); setErrors({ ...errors, department: "" }); }}>
                    <SelectTrigger className={`h-9 text-xs ${errors.department ? 'border-red-500' : ''}`}>
                      <SelectValue placeholder="请选择部门" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept} value={dept} className="text-xs">
                          {dept}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.department && <span className="text-[10px] text-red-500">{errors.department}</span>}
                </div>
              </div>

              {/* 变更分类和优先级 */}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-xs">变更分类 *</Label>
                  <Select value={category} onValueChange={(v) => setCategory(v as ChangeCategory)}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(categoryMap).map(([key, label]) => (
                        <SelectItem key={key} value={key} className="text-xs">
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">优先级 *</Label>
                  <Select value={priority} onValueChange={(v) => setPriority(v as ChangePriority)}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(priorityMap).map(([key, item]) => (
                        <SelectItem key={key} value={key} className="text-xs">
                          <span className="flex items-center gap-2">
                            <span 
                              className="w-2 h-2 rounded-full" 
                              style={{ backgroundColor: item.color }} 
                            />
                            {item.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">要求完成日期 *</Label>
                  <Input 
                    type="date"
                    value={dueDate}
                    onChange={(e) => { setDueDate(e.target.value); setErrors({ ...errors, dueDate: "" }); }}
                    className={`h-9 text-xs ${errors.dueDate ? 'border-red-500' : ''}`}
                  />
                  {errors.dueDate && <span className="text-[10px] text-red-500">{errors.dueDate}</span>}
                </div>
              </div>

              {/* 变更描述 */}
              <div className="space-y-2">
                <Label className="text-xs">变更描述</Label>
                <Textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="请详细描述变更原因、变更内容、影响分析等..."
                  className="text-xs h-28 resize-none"
                />
              </div>
            </TabsContent>

            <TabsContent value="affected" className="mt-0 space-y-4">
              {/* 零部件搜索 */}
              <div className="space-y-2">
                <Label className="text-xs">添加受影响零部件</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#999]" />
                  <Input 
                    value={partSearch}
                    onChange={(e) => setPartSearch(e.target.value)}
                    placeholder="搜索零部件编码或名称..."
                    className="h-9 text-xs pl-9"
                  />
                </div>
              </div>

              {/* 搜索结果 */}
              {partSearch && (
                <div className="border border-[#e5e9ef] rounded max-h-32 overflow-y-auto">
                  {availableParts.length > 0 ? (
                    availableParts.map((part) => (
                      <div 
                        key={part.id}
                        onClick={() => addPart(part)}
                        className="flex items-center justify-between px-3 py-2 hover:bg-[#f5f7fa] cursor-pointer text-xs"
                      >
                        <span>
                          <span className="text-[#4a90d9] mr-2">{part.id}</span>
                          <span className="text-[#666]">{part.name}</span>
                          <span className="text-[10px] text-[#999] ml-2">Rev.{part.revision}</span>
                        </span>
                        <Plus className="h-3.5 w-3.5 text-[#52c41a]" />
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-2 text-xs text-[#999]">无匹配结果</div>
                  )}
                </div>
              )}

              {/* 已添加的零部件 */}
              <div className="space-y-2">
                <Label className="text-xs">已添加 ({affectedParts.length}项)</Label>
                {affectedParts.length > 0 ? (
                  <div className="space-y-2">
                    {affectedParts.map((part) => (
                      <div 
                        key={part.partNo}
                        className="p-3 bg-[#fafbfc] rounded border border-[#e5e9ef]"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span>
                            <span className="text-xs text-[#4a90d9] font-medium mr-2">{part.partNo}</span>
                            <span className="text-xs text-[#333]">{part.partName}</span>
                          </span>
                          <button 
                            onClick={() => removePart(part.partNo)}
                            className="p-0.5 text-[#999] hover:text-[#f5222d]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <Label className="text-[10px] text-[#999]">变更内容</Label>
                            <Input 
                              value={part.changeContent}
                              onChange={(e) => updatePart(part.partNo, "changeContent", e.target.value)}
                              placeholder="如: 材料变更"
                              className="h-7 text-[10px] mt-1"
                            />
                          </div>
                          <div>
                            <Label className="text-[10px] text-[#999]">变更前</Label>
                            <Input 
                              value={part.beforeValue}
                              onChange={(e) => updatePart(part.partNo, "beforeValue", e.target.value)}
                              placeholder="原值"
                              className="h-7 text-[10px] mt-1"
                            />
                          </div>
                          <div>
                            <Label className="text-[10px] text-[#999]">变更后</Label>
                            <Input 
                              value={part.afterValue}
                              onChange={(e) => updatePart(part.partNo, "afterValue", e.target.value)}
                              placeholder="新值"
                              className="h-7 text-[10px] mt-1"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-[#999] py-8 text-center border border-dashed border-[#e5e9ef] rounded">
                    暂未添加受影响零部件，请搜索并添加
                  </div>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <DialogFooter className="border-t pt-4">
          <Button 
            variant="outline" 
            onClick={() => { onOpenChange(false); resetForm(); }}
            className="h-8 text-xs"
          >
            取消
          </Button>
          <Button 
            variant="outline"
            onClick={() => handleCreate(true)}
            className="h-8 text-xs"
          >
            保存并继续
          </Button>
          <Button 
            onClick={() => handleCreate(false)}
            className="h-8 text-xs bg-[#4a90d9] hover:bg-[#357abd]"
          >
            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
            创建变更单
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
