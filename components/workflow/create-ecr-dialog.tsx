"use client"

import { useState } from "react"
import { X, FileText, Plus, Trash2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import { Checkbox } from "@/components/ui/checkbox"
import { type WorkflowType, workflowTemplates, type BOMDiffItem } from "@/lib/workflow-store"
import { useEBOMStore } from "@/lib/ebom-store"
import { type ChangeCategory, type ChangePriority, categoryMap, priorityMap } from "@/lib/change-types"

interface CreateECRDialogProps {
  open: boolean
  onClose: () => void
  onSubmit: (data: {
    workflowType: WorkflowType
    title: string
    description: string
    linkedEBOMIds: string[]
    changeCategory: ChangeCategory
    changePriority: ChangePriority
    changeReason: string
    dueDate: string
    requestor: string
    department: string
    reviewer: string
    diffItems: Omit<BOMDiffItem, 'id'>[]
  }) => void
}

export function CreateECRDialog({ open, onClose, onSubmit }: CreateECRDialogProps) {
  const { records: ebomRecords, getBOMItems } = useEBOMStore()
  
  // 表单状态
  const [workflowType, setWorkflowType] = useState<WorkflowType>('standard_change')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [selectedEBOMIds, setSelectedEBOMIds] = useState<string[]>([])
  const [changeCategory, setChangeCategory] = useState<ChangeCategory>('design_change')
  const [changePriority, setChangePriority] = useState<ChangePriority>('medium')
  const [changeReason, setChangeReason] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [requestor, setRequestor] = useState('admin')
  const [department, setDepartment] = useState('研发部')
  const [reviewer, setReviewer] = useState('')
  
  // EBOM搜索
  const [ebomSearch, setEBOMSearch] = useState('')
  
  // 差异项
  const [diffItems, setDiffItems] = useState<Omit<BOMDiffItem, 'id'>[]>([])
  const [showDiffEditor, setShowDiffEditor] = useState(false)
  
  // 过滤EBOM列表（只显示已发布的）
  const availableEBOMs = ebomRecords.filter(r => 
    r.bomStatus === 'released' &&
    (ebomSearch === '' || 
     r.materialCode.includes(ebomSearch) || 
     r.materialName.includes(ebomSearch))
  )
  
  // 选择/取消选择EBOM
  const toggleEBOM = (id: string) => {
    setSelectedEBOMIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    )
  }
  
  // 添加差异项
  const addDiffItem = () => {
    setDiffItems(prev => [...prev, {
      type: 'modify',
      parentName: '',
      partNo: '',
      partName: '',
      specModel: '',
      material: '',
      surfaceTreatment: '',
      heatTreatment: '',
      numerator: 1,
      denominator: 1,
      affectedQty: 0,
      changeReason: '',
      erpVersion: '',
      revision: '',
      engineerRemark: '',
      purchaseStatus: '',
      productionStatus: '',
      beforeValue: '',
      afterValue: '',
    }])
  }
  
  // 更新差异项
  const updateDiffItem = (index: number, data: Partial<BOMDiffItem>) => {
    setDiffItems(prev => prev.map((item, i) => i === index ? { ...item, ...data } : item))
  }
  
  // 删除差异项
  const removeDiffItem = (index: number) => {
    setDiffItems(prev => prev.filter((_, i) => i !== index))
  }
  
  // 提交
  const handleSubmit = () => {
    if (!title || selectedEBOMIds.length === 0 || !changeReason) {
      alert('请填写完整信息（标题、关联EBOM、变更原因）')
      return
    }
    
    onSubmit({
      workflowType,
      title,
      description,
      linkedEBOMIds: selectedEBOMIds,
      changeCategory,
      changePriority,
      changeReason,
      dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      requestor,
      department,
      reviewer,
      diffItems,
    })
    
    // 重置表单
    setTitle('')
    setDescription('')
    setSelectedEBOMIds([])
    setDiffItems([])
    setChangeReason('')
    onClose()
  }
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-[#e8e8e8] bg-[#f5f7fa]">
          <DialogTitle className="text-base font-medium text-[#333] flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            发起变更请求 (ECR)
          </DialogTitle>
        </DialogHeader>
        
        <div className="p-6 space-y-6">
          {/* 流程类型选择 */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-[#333]">选择变更流程</h3>
            <div className="grid grid-cols-3 gap-3">
              {(Object.keys(workflowTemplates) as WorkflowType[]).map(type => (
                <div
                  key={type}
                  onClick={() => setWorkflowType(type)}
                  className={`p-3 border rounded cursor-pointer transition-colors ${
                    workflowType === type 
                      ? 'border-primary bg-primary/5' 
                      : 'border-[#e8e8e8] hover:border-primary/50'
                  }`}
                >
                  <div className="text-sm font-medium text-[#333]">
                    {workflowTemplates[type].name}
                  </div>
                  <div className="text-xs text-[#999] mt-1">
                    {workflowTemplates[type].description}
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {/* 基本信息 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs text-[#666]">
                <span className="text-red-500">*</span> 变更标题
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="请输入变更标题"
                className="h-8 text-sm"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[#666]">申请人</label>
              <Select value={requestor} onValueChange={setRequestor}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">admin</SelectItem>
                  <SelectItem value="张工">张工</SelectItem>
                  <SelectItem value="李工">李工</SelectItem>
                  <SelectItem value="王工">王工</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[#666]">变更类型</label>
              <Select value={changeCategory} onValueChange={(v) => setChangeCategory(v as ChangeCategory)}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(categoryMap).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[#666]">优先级</label>
              <Select value={changePriority} onValueChange={(v) => setChangePriority(v as ChangePriority)}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(priorityMap).map(([key, { label }]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[#666]">所属部门</label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="研发部">研发部</SelectItem>
                  <SelectItem value="工艺部">工艺部</SelectItem>
                  <SelectItem value="质量部">质量部</SelectItem>
                  <SelectItem value="生产部">生产部</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-xs text-[#666]">要求完成日期</label>
              <Input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="text-xs text-[#666]">
              <span className="text-red-500">*</span> 变更原因
            </label>
            <Textarea
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder="请详细描述变更原因..."
              className="min-h-[60px] text-sm"
            />
          </div>
          
          <div className="space-y-2">
            <label className="text-xs text-[#666]">变更说明</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="请输入变更详细说明..."
              className="min-h-[60px] text-sm"
            />
          </div>
          
          {/* 关联EBOM */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#333]">
                <span className="text-red-500">*</span> 选择受影响的EBOM
              </h3>
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-[#999]" />
                <Input
                  value={ebomSearch}
                  onChange={(e) => setEBOMSearch(e.target.value)}
                  placeholder="搜索物料编码/名称"
                  className="w-48 h-7 text-xs"
                />
              </div>
            </div>
            <div className="border border-[#e8e8e8] rounded max-h-40 overflow-y-auto">
              {availableEBOMs.length === 0 ? (
                <div className="p-4 text-center text-sm text-[#999]">
                  暂无已发布的EBOM
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead className="bg-[#fafafa] sticky top-0">
                    <tr className="border-b border-[#e8e8e8]">
                      <th className="w-8 p-2"></th>
                      <th className="text-left p-2 font-medium text-[#666]">物料编码</th>
                      <th className="text-left p-2 font-medium text-[#666]">物料名称</th>
                      <th className="text-left p-2 font-medium text-[#666]">版本</th>
                      <th className="text-left p-2 font-medium text-[#666]">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {availableEBOMs.slice(0, 10).map(record => (
                      <tr 
                        key={record.id} 
                        className={`border-b border-[#f0f0f0] cursor-pointer ${
                          selectedEBOMIds.includes(record.id) ? 'bg-primary/5' : 'hover:bg-[#fafafa]'
                        }`}
                        onClick={() => toggleEBOM(record.id)}
                      >
                        <td className="p-2 text-center">
                          <Checkbox 
                            checked={selectedEBOMIds.includes(record.id)}
                            onCheckedChange={() => toggleEBOM(record.id)}
                          />
                        </td>
                        <td className="p-2 text-primary">{record.materialCode}</td>
                        <td className="p-2 text-[#333]">{record.materialName}</td>
                        <td className="p-2 text-[#666]">{record.erpVersion}</td>
                        <td className="p-2">
                          <span className="px-1.5 py-0.5 bg-green-100 text-green-600 text-xs rounded">
                            已发布
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            {selectedEBOMIds.length > 0 && (
              <div className="text-xs text-[#666]">
                已选择 {selectedEBOMIds.length} 个EBOM
              </div>
            )}
          </div>
          
          {/* 变更明细 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#333]">变更明细（可选）</h3>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-7 text-xs"
                onClick={addDiffItem}
              >
                <Plus className="w-3 h-3 mr-1" />
                添加差异项
              </Button>
            </div>
            
            {diffItems.length > 0 && (
              <div className="border border-[#e8e8e8] rounded overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-[#fafafa]">
                    <tr className="border-b border-[#e8e8e8]">
                      <th className="text-left p-2 font-medium text-[#666]">类型</th>
                      <th className="text-left p-2 font-medium text-[#666]">零件编码</th>
                      <th className="text-left p-2 font-medium text-[#666]">零件名称</th>
                      <th className="text-left p-2 font-medium text-[#666]">变更前</th>
                      <th className="text-left p-2 font-medium text-[#666]">变更后</th>
                      <th className="text-left p-2 font-medium text-[#666]">变更原因</th>
                      <th className="w-16 p-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {diffItems.map((item, index) => (
                      <tr key={index} className="border-b border-[#f0f0f0]">
                        <td className="p-2">
                          <Select 
                            value={item.type} 
                            onValueChange={(v) => updateDiffItem(index, { type: v as 'add' | 'delete' | 'modify' })}
                          >
                            <SelectTrigger className="h-6 text-xs w-16">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="add">新增</SelectItem>
                              <SelectItem value="delete">删除</SelectItem>
                              <SelectItem value="modify">修改</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                        <td className="p-2">
                          <Input
                            value={item.partNo}
                            onChange={(e) => updateDiffItem(index, { partNo: e.target.value })}
                            className="h-6 text-xs"
                            placeholder="零件编码"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            value={item.partName}
                            onChange={(e) => updateDiffItem(index, { partName: e.target.value })}
                            className="h-6 text-xs"
                            placeholder="零件名称"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            value={item.beforeValue || ''}
                            onChange={(e) => updateDiffItem(index, { beforeValue: e.target.value })}
                            className="h-6 text-xs"
                            placeholder="变更前"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            value={item.afterValue || ''}
                            onChange={(e) => updateDiffItem(index, { afterValue: e.target.value })}
                            className="h-6 text-xs"
                            placeholder="变更后"
                          />
                        </td>
                        <td className="p-2">
                          <Input
                            value={item.changeReason}
                            onChange={(e) => updateDiffItem(index, { changeReason: e.target.value })}
                            className="h-6 text-xs"
                            placeholder="变更原因"
                          />
                        </td>
                        <td className="p-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 text-red-500 hover:text-red-600"
                            onClick={() => removeDiffItem(index)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
        
        {/* 底部操作 */}
        <div className="px-6 py-4 border-t border-[#e8e8e8] bg-[#fafafa] flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} className="h-8 text-sm">
            取消
          </Button>
          <Button onClick={handleSubmit} className="h-8 text-sm bg-primary text-primary-foreground">
            发起ECR
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
