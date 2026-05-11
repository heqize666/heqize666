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
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowRight, AlertCircle, CheckCircle2 } from "lucide-react"
import { 
  type ChangeRequest, 
  type ChangeType, 
  typeMap, 
  changeFlowMap,
  categoryMap,
  type ChangeCategory
} from "@/lib/change-types"

interface ConvertDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sourceItem: ChangeRequest | null
  onConvert: (targetType: ChangeType, data: Partial<ChangeRequest>) => void
}

export function ConvertDialog({ open, onOpenChange, sourceItem, onConvert }: ConvertDialogProps) {
  const [targetType, setTargetType] = useState<ChangeType | "">("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState<ChangeCategory>("design")
  const [copyAffectedParts, setCopyAffectedParts] = useState(true)
  const [copyAttachments, setCopyAttachments] = useState(true)

  if (!sourceItem) return null

  const sourceType = sourceItem.changeType
  const availableTargets = changeFlowMap[sourceType]?.canConvertTo || []

  const handleConvert = () => {
    if (!targetType) return
    
    onConvert(targetType, {
      title: title || `[转换] ${sourceItem.title}`,
      description: description || sourceItem.description,
      category,
      affectedParts: copyAffectedParts ? sourceItem.affectedParts : [],
    })
    
    onOpenChange(false)
    // Reset form
    setTargetType("")
    setTitle("")
    setDescription("")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            变更单转换
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            将当前变更单转换为其他类型的变更单
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* 转换方向显示 */}
          <div className="flex items-center justify-center gap-3 p-4 bg-[#f5f7fa] rounded-lg">
            <div className="text-center">
              <span 
                className="inline-block px-2 py-1 rounded text-xs font-medium mb-1"
                style={{ 
                  color: typeMap[sourceType].color, 
                  backgroundColor: `${typeMap[sourceType].color}15` 
                }}
              >
                {typeMap[sourceType].label}
              </span>
              <div className="text-xs text-[#666]">{sourceItem.changeNo}</div>
            </div>
            <ArrowRight className="h-5 w-5 text-[#4a90d9]" />
            <div className="text-center">
              {targetType ? (
                <>
                  <span 
                    className="inline-block px-2 py-1 rounded text-xs font-medium mb-1"
                    style={{ 
                      color: typeMap[targetType].color, 
                      backgroundColor: `${typeMap[targetType].color}15` 
                    }}
                  >
                    {typeMap[targetType].label}
                  </span>
                  <div className="text-xs text-[#666]">新变更单</div>
                </>
              ) : (
                <span className="text-xs text-[#999]">请选择目标类型</span>
              )}
            </div>
          </div>

          {availableTargets.length === 0 ? (
            <div className="flex items-center gap-2 p-3 bg-[#fff7e6] rounded text-xs text-[#fa8c16]">
              <AlertCircle className="h-4 w-4" />
              <span>{typeMap[sourceType].fullName}不支持转换为其他类型</span>
            </div>
          ) : (
            <>
              {/* 目标类型选择 */}
              <div className="space-y-2">
                <Label className="text-xs">目标类型 *</Label>
                <Select value={targetType} onValueChange={(v) => setTargetType(v as ChangeType)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="请选择转换目标类型" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTargets.map((type) => (
                      <SelectItem key={type} value={type} className="text-xs">
                        <span className="flex items-center gap-2">
                          <span 
                            className="w-2 h-2 rounded-full" 
                            style={{ backgroundColor: typeMap[type].color }} 
                          />
                          {typeMap[type].label} - {typeMap[type].fullName}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 新变更单标题 */}
              <div className="space-y-2">
                <Label className="text-xs">变更标题</Label>
                <Input 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={`[转换] ${sourceItem.title}`}
                  className="h-9 text-xs"
                />
              </div>

              {/* 变更分类 */}
              <div className="space-y-2">
                <Label className="text-xs">变更分类</Label>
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

              {/* 变更说明 */}
              <div className="space-y-2">
                <Label className="text-xs">变更说明</Label>
                <Textarea 
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="请输入转换说明..."
                  className="text-xs h-20 resize-none"
                />
              </div>

              {/* 数据继承选项 */}
              <div className="space-y-3 p-3 bg-[#fafbfc] rounded border border-[#e5e9ef]">
                <div className="text-xs font-medium text-[#333]">数据继承选项</div>
                <div className="flex items-center gap-2">
                  <Checkbox 
                    id="copyParts" 
                    checked={copyAffectedParts}
                    onCheckedChange={(checked) => setCopyAffectedParts(checked as boolean)}
                    className="h-3.5 w-3.5"
                  />
                  <label htmlFor="copyParts" className="text-xs text-[#666] cursor-pointer">
                    继承受影响零部件 ({sourceItem.affectedParts.length}项)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox 
                    id="copyAttachments" 
                    checked={copyAttachments}
                    onCheckedChange={(checked) => setCopyAttachments(checked as boolean)}
                    className="h-3.5 w-3.5"
                  />
                  <label htmlFor="copyAttachments" className="text-xs text-[#666] cursor-pointer">
                    继承附件文档
                  </label>
                </div>
              </div>

              {/* 转换提示 */}
              {targetType && (
                <div className="flex items-start gap-2 p-3 bg-[#e6f7ff] rounded text-xs text-[#1890ff]">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-medium mb-1">转换后:</div>
                    <ul className="list-disc list-inside text-[#666] space-y-0.5">
                      <li>将创建新的{typeMap[targetType].fullName}</li>
                      <li>原{typeMap[sourceType].fullName}状态将变更为"已转换"</li>
                      <li>两个变更单将建立关联关系</li>
                    </ul>
                  </div>
                </div>
              )}
            </>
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
            onClick={handleConvert}
            disabled={!targetType || availableTargets.length === 0}
            className="h-8 text-xs bg-[#4a90d9] hover:bg-[#357abd]"
          >
            确认转换
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
