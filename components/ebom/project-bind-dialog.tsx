"use client"

import { useState, useMemo } from "react"
import { Search, X, Link2, Unlink } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { type EBOMRecord, type ProjectInfo, mockProjects } from "@/lib/ebom-types"

interface ProjectBindDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  record: EBOMRecord | null
  onBind: (recordId: string, projectCode: string, projectName: string) => void
  onUnbind: (recordId: string) => void
}

const statusColor: Record<string, { text: string; bg: string }> = {
  "进行中": { text: "#4a90d9", bg: "#e6f4ff" },
  "计划中": { text: "#fa8c16", bg: "#fff7e6" },
  "已完成": { text: "#52c41a", bg: "#f6ffed" },
  "已暂停": { text: "#999",    bg: "#f5f5f5" },
}

export function ProjectBindDialog({
  open,
  onOpenChange,
  record,
  onBind,
  onUnbind,
}: ProjectBindDialogProps) {
  const [keyword, setKeyword] = useState("")
  const [selectedProject, setSelectedProject] = useState<ProjectInfo | null>(null)

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    if (!kw) return mockProjects
    return mockProjects.filter(p =>
      p.projectCode.toLowerCase().includes(kw) ||
      p.projectName.toLowerCase().includes(kw) ||
      p.manager.toLowerCase().includes(kw) ||
      p.department.toLowerCase().includes(kw)
    )
  }, [keyword])

  const handleConfirm = () => {
    if (!record || !selectedProject) return
    onBind(record.id, selectedProject.projectCode, selectedProject.projectName)
    onOpenChange(false)
    setSelectedProject(null)
    setKeyword("")
  }

  const handleUnbind = () => {
    if (!record) return
    onUnbind(record.id)
    onOpenChange(false)
    setSelectedProject(null)
    setKeyword("")
  }

  const handleClose = () => {
    onOpenChange(false)
    setSelectedProject(null)
    setKeyword("")
  }

  if (!record) return null

  const currentProjectCode = record.linkedProjectCode

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="p-0 flex flex-col gap-0 overflow-hidden"
        style={{ width: "780px", maxWidth: "95vw", height: "580px", maxHeight: "90vh" }}
      >
        <DialogHeader className="px-5 py-3.5 border-b border-[#e5e9ef] shrink-0">
          <DialogTitle className="text-sm font-medium text-[#262626] flex items-center gap-2">
            <Link2 className="h-4 w-4 text-[#4a90d9]" />
            关联项目
          </DialogTitle>
        </DialogHeader>

        {/* BOM信息栏 */}
        <div className="px-5 py-2.5 bg-[#f8fafc] border-b border-[#e5e9ef] shrink-0">
          <div className="flex items-center gap-6 text-xs text-[#555]">
            <span>
              <span className="text-[#999] mr-1">物料编码：</span>
              <span className="font-mono text-[#1677ff] font-medium">{record.materialCode}</span>
            </span>
            <span>
              <span className="text-[#999] mr-1">物料名称：</span>
              <span className="text-[#262626]">{record.materialName}</span>
            </span>
            {currentProjectCode && (
              <span className="flex items-center gap-1.5">
                <span className="text-[#999] mr-1">当前关联项目：</span>
                <span className="px-2 py-0.5 bg-[#e6f4ff] text-[#4a90d9] rounded text-[11px] font-medium">
                  {currentProjectCode}
                </span>
                <span className="text-[#262626]">{record.linkedProjectName}</span>
              </span>
            )}
          </div>
        </div>

        {/* 搜索栏 */}
        <div className="px-5 py-3 border-b border-[#e5e9ef] shrink-0">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#bbb]" />
            <Input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="搜索项目编号/名称/负责人..."
              className="h-8 pl-8 pr-3 text-xs border-[#dce0e8] focus:border-[#4a90d9]"
            />
            {keyword && (
              <button
                onClick={() => setKeyword("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#bbb] hover:text-[#666]"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* 项目列表 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-[#f5f7fa] border-b border-[#e5e9ef]">
              <tr>
                <th className="w-10 px-3 py-2.5 text-center text-[#555] font-medium"></th>
                <th className="px-3 py-2.5 text-left text-[#555] font-medium w-32">项目编号</th>
                <th className="px-3 py-2.5 text-left text-[#555] font-medium">项目名称</th>
                <th className="px-3 py-2.5 text-left text-[#555] font-medium w-20">项目类型</th>
                <th className="px-3 py-2.5 text-left text-[#555] font-medium w-24">所属部门</th>
                <th className="px-3 py-2.5 text-left text-[#555] font-medium w-16">负责人</th>
                <th className="px-3 py-2.5 text-center text-[#555] font-medium w-16">状态</th>
                <th className="px-3 py-2.5 text-left text-[#555] font-medium w-24">开始日期</th>
                <th className="px-3 py-2.5 text-left text-[#555] font-medium w-24">结束日期</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-[#bbb]">
                    未找到匹配的项目
                  </td>
                </tr>
              )}
              {filtered.map(p => {
                const isSelected = selectedProject?.id === p.id
                const isCurrent = p.projectCode === currentProjectCode
                const sc = statusColor[p.status] ?? { text: "#999", bg: "#f5f5f5" }
                return (
                  <tr
                    key={p.id}
                    className={cn(
                      "border-b border-[#f5f5f5] cursor-pointer transition-colors",
                      isSelected ? "bg-[#e6f4ff]" : "hover:bg-[#fafafa]"
                    )}
                    onClick={() => setSelectedProject(isSelected ? null : p)}
                  >
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="radio"
                        checked={isSelected}
                        onChange={() => setSelectedProject(p)}
                        className="accent-[#4a90d9]"
                        onClick={e => e.stopPropagation()}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono text-[#1677ff]">{p.projectCode}</span>
                      {isCurrent && (
                        <span className="ml-1.5 px-1 py-0.5 text-[9px] bg-[#e6f4ff] text-[#4a90d9] rounded">当前</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-[#262626] font-medium">{p.projectName}</td>
                    <td className="px-3 py-2.5 text-[#555]">{p.projectType}</td>
                    <td className="px-3 py-2.5 text-[#555]">{p.department}</td>
                    <td className="px-3 py-2.5 text-[#555]">{p.manager}</td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className="px-1.5 py-0.5 rounded text-[11px]"
                        style={{ color: sc.text, backgroundColor: sc.bg }}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#888]">{p.startDate}</td>
                    <td className="px-3 py-2.5 text-[#888]">{p.endDate}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* 底部操作栏 */}
        <div className="px-5 py-3 border-t border-[#e5e9ef] shrink-0 flex items-center justify-between bg-white">
          <div className="text-xs text-[#999]">
            共 {filtered.length} 条项目
            {selectedProject && (
              <span className="ml-3 text-[#4a90d9]">
                已选：<b>{selectedProject.projectCode}</b> {selectedProject.projectName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {currentProjectCode && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 px-3 text-xs text-red-500 border-red-200 hover:bg-red-50"
                onClick={handleUnbind}
              >
                <Unlink className="h-3.5 w-3.5 mr-1" />
                解除关联
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              className="h-8 px-3 text-xs border-[#dce0e8]"
              onClick={handleClose}
            >
              取消
            </Button>
            <Button
              size="sm"
              className="h-8 px-3 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
              disabled={!selectedProject}
              onClick={handleConfirm}
            >
              确定关联
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
