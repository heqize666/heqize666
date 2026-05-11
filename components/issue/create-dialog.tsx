"use client"

import { useState } from "react"
import { AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  type IssueNature,
  type IssueSource,
  type IssueType,
  type IssueSeverity,
  issueNatureMap,
} from "@/lib/issue-types"

interface CreateIssueDialogProps {
  open: boolean
  onClose: () => void
  onCreate: (data: {
    title: string
    description: string
    nature?: IssueNature
    customerBase?: string
    machineType?: string
    equipmentType?: string
    equipmentGeneration?: string
    issueCategory?: string
    location?: string
    reporter: string
    reporterDept: string
    reportDate?: string
    rootCause?: string
    improvementPlan?: string
    progress?: string
    source: IssueSource
    type: IssueType
    severity: IssueSeverity
    affectedProducts: string[]
    affectedParts: string[]
    dueDate: string
  }) => void
}

const emptyForm = {
  title: "",
  description: "",
  nature: "" as IssueNature | "",
  customerBase: "",
  machineType: "",
  equipmentType: "",
  equipmentGeneration: "",
  issueCategory: "",
  location: "",
  reporter: "",
  reporterDept: "质量部",
  reportDate: "",
  rootCause: "",
  improvementPlan: "",
  progress: "",
}

export function CreateIssueDialog({ open, onClose, onCreate }: CreateIssueDialogProps) {
  const [form, setForm] = useState({ ...emptyForm })

  const update = (key: keyof typeof emptyForm, value: string) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const handleSubmit = () => {
    if (!form.description) {
      alert("请填写问题描述")
      return
    }
    onCreate({
      title: form.description.slice(0, 50),
      description: form.description,
      nature: (form.nature as IssueNature) || undefined,
      customerBase: form.customerBase || undefined,
      machineType: form.machineType || undefined,
      equipmentType: form.equipmentType || undefined,
      equipmentGeneration: form.equipmentGeneration || undefined,
      issueCategory: form.issueCategory || undefined,
      location: form.location || undefined,
      reporter: form.reporter || "admin",
      reporterDept: form.reporterDept,
      reportDate: form.reportDate || new Date().toISOString().split("T")[0],
      rootCause: form.rootCause || undefined,
      improvementPlan: form.improvementPlan || undefined,
      progress: form.progress || undefined,
      source: "production" as IssueSource,
      type: "quality" as IssueType,
      severity: "minor" as IssueSeverity,
      affectedProducts: [],
      affectedParts: [],
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    })
    setForm({ ...emptyForm })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl p-0 gap-0">
        <DialogHeader className="px-5 py-3 border-b border-[#f0f0f0] bg-[#fafafa]">
          <DialogTitle className="text-sm font-medium flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#fa8c16]" />
            新增问题
          </DialogTitle>
        </DialogHeader>

        <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto">
          {/* 第一行：问题性质 + 客户基地 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">问题性质</Label>
              <Select value={form.nature} onValueChange={v => update("nature", v)}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="请选择" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(issueNatureMap).map(([key, val]) => (
                    <SelectItem key={key} value={key} className="text-xs">{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">客户基地</Label>
              <Input
                value={form.customerBase}
                onChange={e => update("customerBase", e.target.value)}
                placeholder="如：杭州基地"
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* 第二行：机台种类 + 设备类型 + 设备代次 */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">机台种类</Label>
              <Input
                value={form.machineType}
                onChange={e => update("machineType", e.target.value)}
                placeholder="如：BMS-3000"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">设备类型</Label>
              <Input
                value={form.equipmentType}
                onChange={e => update("equipmentType", e.target.value)}
                placeholder="如：电池管理系统"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">设备代次</Label>
              <Input
                value={form.equipmentGeneration}
                onChange={e => update("equipmentGeneration", e.target.value)}
                placeholder="如：V3.0"
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* 第三行：问题分类 + 部位 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">问题分类</Label>
              <Input
                value={form.issueCategory}
                onChange={e => update("issueCategory", e.target.value)}
                placeholder="如：功能问题、尺寸问题"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">部位</Label>
              <Input
                value={form.location}
                onChange={e => update("location", e.target.value)}
                placeholder="如：充电控制板"
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* 问题描述 */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#595959]">
              <span className="text-[#f5222d]">* </span>问题描述
            </Label>
            <Textarea
              value={form.description}
              onChange={e => update("description", e.target.value)}
              placeholder="详细描述问题现象、发生条件等"
              className="text-xs min-h-[72px] resize-none"
            />
          </div>

          {/* 第��行：反馈人 + 反馈时间 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">反馈人</Label>
              <Input
                value={form.reporter}
                onChange={e => update("reporter", e.target.value)}
                placeholder="姓名"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-[#595959]">反馈时间</Label>
              <Input
                type="date"
                value={form.reportDate}
                onChange={e => update("reportDate", e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* 原因分析 */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#595959]">原因分析</Label>
            <Textarea
              value={form.rootCause}
              onChange={e => update("rootCause", e.target.value)}
              placeholder="描述问题的根本原因"
              className="text-xs min-h-[60px] resize-none"
            />
          </div>

          {/* 改善措施/计划 */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#595959]">改善措施/计划</Label>
            <Textarea
              value={form.improvementPlan}
              onChange={e => update("improvementPlan", e.target.value)}
              placeholder="描述改善措施和计划"
              className="text-xs min-h-[60px] resize-none"
            />
          </div>

          {/* 项目进度 */}
          <div className="space-y-1.5">
            <Label className="text-xs text-[#595959]">项目进度</Label>
            <Input
              value={form.progress}
              onChange={e => update("progress", e.target.value)}
              placeholder="如：已完成测试，待发布"
              className="h-8 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-3 border-t border-[#f0f0f0] bg-[#fafafa]">
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs h-8">
            取消
          </Button>
          <Button
            size="sm"
            onClick={handleSubmit}
            className="text-xs h-8 bg-[#1890ff] hover:bg-[#096dd9]"
          >
            创建
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
