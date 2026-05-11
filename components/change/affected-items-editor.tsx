"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, Trash2, Edit, Search, Package, ArrowRight } from "lucide-react"
import { type AffectedItem } from "@/lib/change-types"
import { cn } from "@/lib/utils"

// 模拟零部件库
const partLibrary = [
  { id: "1302002375", name: "汇流板", revision: "A", material: "AL 6061" },
  { id: "1302002374", name: "配电板", revision: "B", material: "镀锌板" },
  { id: "1302002373", name: "风扇门", revision: "A", material: "冷板" },
  { id: "1302002372", name: "下机架顶封板2", revision: "A", material: "冷板" },
  { id: "1302002371", name: "支撑钣金", revision: "C", material: "冷板" },
  { id: "1302002370", name: "门", revision: "A", material: "冷板" },
  { id: "1302002369", name: "风扇门", revision: "B", material: "冷板" },
  { id: "1302002368", name: "门", revision: "A", material: "冷板" },
  { id: "1302002367", name: "侧门", revision: "A", material: "冷板" },
  { id: "1302002366", name: "开关保护罩", revision: "A", material: "冷板" },
  { id: "1302002365", name: "断路开关支架", revision: "A", material: "冷板" },
  { id: "1402000821", name: "SMC气源模组-300系列", revision: "A", material: "-" },
  { id: "1402000820", name: "分气模块", revision: "B", material: "铝合金" },
  { id: "1402000819", name: "下门2", revision: "A", material: "冷板QT235" },
  { id: "1402000818", name: "下门2", revision: "A", material: "冷板QT235" },
]

// 变更内容类型
const changeContentTypes = [
  { value: "material", label: "材料变更" },
  { value: "dimension", label: "尺寸变更" },
  { value: "process", label: "工艺变更" },
  { value: "structure", label: "结构变更" },
  { value: "surface", label: "表面处理变更" },
  { value: "supplier", label: "供应商变更" },
  { value: "spec", label: "规格变更" },
  { value: "other", label: "其他" },
]

interface AffectedItemsEditorProps {
  items: AffectedItem[]
  onAdd: (item: Omit<AffectedItem, 'id'>) => void
  onRemove: (id: string) => void
  onUpdate: (id: string, data: Partial<AffectedItem>) => void
  readOnly?: boolean
}

export function AffectedItemsEditor({ 
  items, 
  onAdd, 
  onRemove, 
  onUpdate, 
  readOnly = false 
}: AffectedItemsEditorProps) {
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingItem, setEditingItem] = useState<AffectedItem | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  
  // 新增表单状态
  const [selectedPart, setSelectedPart] = useState<typeof partLibrary[0] | null>(null)
  const [changeContent, setChangeContent] = useState("")
  const [beforeValue, setBeforeValue] = useState("")
  const [afterValue, setAfterValue] = useState("")

  const filteredParts = partLibrary.filter(p => 
    !items.some(i => i.partNo === p.id) &&
    (p.id.includes(searchQuery) || p.name.includes(searchQuery))
  )

  const handleAdd = () => {
    if (!selectedPart || !changeContent) return
    
    onAdd({
      partNo: selectedPart.id,
      partName: selectedPart.name,
      revision: selectedPart.revision,
      changeContent,
      beforeValue,
      afterValue,
    })
    
    resetForm()
    setShowAddDialog(false)
  }

  const handleEdit = () => {
    if (!editingItem) return
    
    onUpdate(editingItem.id, {
      changeContent: editingItem.changeContent,
      beforeValue: editingItem.beforeValue,
      afterValue: editingItem.afterValue,
    })
    
    setShowEditDialog(false)
    setEditingItem(null)
  }

  const resetForm = () => {
    setSelectedPart(null)
    setChangeContent("")
    setBeforeValue("")
    setAfterValue("")
    setSearchQuery("")
  }

  const openEditDialog = (item: AffectedItem) => {
    setEditingItem({ ...item })
    setShowEditDialog(true)
  }

  return (
    <div className="space-y-3">
      {/* 头部 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-[#666]">
          <Package className="h-4 w-4" />
          <span>影响零部件 ({items.length}项)</span>
        </div>
        {!readOnly && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowAddDialog(true)}
            className="h-7 text-xs text-[#4a90d9] border-[#4a90d9] hover:bg-[#e6f7ff]"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            添加零部件
          </Button>
        )}
      </div>

      {/* 列表 */}
      {items.length > 0 ? (
        <div className="space-y-2">
          {items.map((item) => (
            <div 
              key={item.id}
              className="p-3 bg-[#fafbfc] rounded border border-[#e5e9ef] hover:border-[#4a90d9] transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="text-xs font-medium text-[#4a90d9] mr-2">{item.partNo}</span>
                  <span className="text-xs text-[#333]">{item.partName}</span>
                  <span className="text-[10px] text-[#999] ml-2">Rev.{item.revision}</span>
                </div>
                {!readOnly && (
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => openEditDialog(item)}
                      className="p-1 text-[#4a90d9] hover:bg-[#e6f7ff] rounded"
                    >
                      <Edit className="h-3.5 w-3.5" />
                    </button>
                    <button 
                      onClick={() => onRemove(item.id)}
                      className="p-1 text-[#f5222d] hover:bg-[#fff1f0] rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <div className="text-[10px] text-[#666] mb-1">
                <span className="px-1.5 py-0.5 bg-[#e6f7ff] text-[#4a90d9] rounded mr-2">
                  {item.changeContent}
                </span>
              </div>
              {(item.beforeValue || item.afterValue) && (
                <div className="flex items-center gap-1 text-[10px] mt-2 p-2 bg-white rounded">
                  <span className="text-[#f5222d]">{item.beforeValue || '-'}</span>
                  <ArrowRight className="h-3 w-3 text-[#999]" />
                  <span className="text-[#52c41a]">{item.afterValue || '-'}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-xs text-[#999] border border-dashed border-[#e5e9ef] rounded">
          <Package className="h-8 w-8 mx-auto mb-2 opacity-30" />
          暂未添加受影响零部件
        </div>
      )}

      {/* 添加对话框 */}
      <Dialog open={showAddDialog} onOpenChange={(open) => { setShowAddDialog(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">添加受影响零部件</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              从零部件库中选择受此变更影响的零部件
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* 搜索零部件 */}
            <div className="space-y-2">
              <Label className="text-xs">选择零部件 *</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#999]" />
                <Input 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索零部件编码或名称..."
                  className="h-9 text-xs pl-9"
                />
              </div>
              
              {/* 搜索结果/已选择 */}
              {selectedPart ? (
                <div className="p-3 bg-[#e6f7ff] rounded border border-[#4a90d9] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-[#4a90d9] mr-2">{selectedPart.id}</span>
                    <span className="text-xs text-[#333]">{selectedPart.name}</span>
                    <span className="text-[10px] text-[#666] ml-2">Rev.{selectedPart.revision}</span>
                  </div>
                  <button 
                    onClick={() => setSelectedPart(null)}
                    className="text-xs text-[#4a90d9] hover:underline"
                  >
                    重新选择
                  </button>
                </div>
              ) : (
                <div className="border border-[#e5e9ef] rounded max-h-40 overflow-y-auto">
                  {filteredParts.length > 0 ? (
                    filteredParts.slice(0, 10).map((part) => (
                      <div 
                        key={part.id}
                        onClick={() => setSelectedPart(part)}
                        className="flex items-center justify-between px-3 py-2 hover:bg-[#f5f7fa] cursor-pointer text-xs border-b last:border-b-0"
                      >
                        <div>
                          <span className="text-[#4a90d9] mr-2">{part.id}</span>
                          <span className="text-[#333]">{part.name}</span>
                          <span className="text-[10px] text-[#999] ml-2">Rev.{part.revision}</span>
                        </div>
                        <span className="text-[10px] text-[#999]">{part.material}</span>
                      </div>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-xs text-[#999] text-center">
                      {searchQuery ? '无匹配结果' : '请输入关键词搜索'}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 变更内容 */}
            <div className="space-y-2">
              <Label className="text-xs">变更内容 *</Label>
              <Select value={changeContent} onValueChange={setChangeContent}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="请选择变更内容类型" />
                </SelectTrigger>
                <SelectContent>
                  {changeContentTypes.map((type) => (
                    <SelectItem key={type.value} value={type.label} className="text-xs">
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 变更前后值 */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">变更前</Label>
                <Input 
                  value={beforeValue}
                  onChange={(e) => setBeforeValue(e.target.value)}
                  placeholder="变更前的值..."
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">变更后</Label>
                <Input 
                  value={afterValue}
                  onChange={(e) => setAfterValue(e.target.value)}
                  placeholder="变更后的值..."
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => { setShowAddDialog(false); resetForm(); }}
              className="h-8 text-xs"
            >
              取消
            </Button>
            <Button 
              onClick={handleAdd}
              disabled={!selectedPart || !changeContent}
              className="h-8 text-xs bg-[#4a90d9] hover:bg-[#357abd]"
            >
              添加
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑对话框 */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">编辑变更内容</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              修改零部件的变更信息
            </DialogDescription>
          </DialogHeader>

          {editingItem && (
            <div className="space-y-4 py-2">
              {/* 零部件信息 */}
              <div className="p-3 bg-[#f5f7fa] rounded">
                <span className="text-xs font-medium text-[#4a90d9] mr-2">{editingItem.partNo}</span>
                <span className="text-xs text-[#333]">{editingItem.partName}</span>
              </div>

              {/* 变更内容 */}
              <div className="space-y-2">
                <Label className="text-xs">变更内容</Label>
                <Select 
                  value={editingItem.changeContent} 
                  onValueChange={(v) => setEditingItem({ ...editingItem, changeContent: v })}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {changeContentTypes.map((type) => (
                      <SelectItem key={type.value} value={type.label} className="text-xs">
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 变更前后值 */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-xs">变更前</Label>
                  <Input 
                    value={editingItem.beforeValue}
                    onChange={(e) => setEditingItem({ ...editingItem, beforeValue: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs">变更后</Label>
                  <Input 
                    value={editingItem.afterValue}
                    onChange={(e) => setEditingItem({ ...editingItem, afterValue: e.target.value })}
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowEditDialog(false)}
              className="h-8 text-xs"
            >
              取消
            </Button>
            <Button 
              onClick={handleEdit}
              className="h-8 text-xs bg-[#4a90d9] hover:bg-[#357abd]"
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
