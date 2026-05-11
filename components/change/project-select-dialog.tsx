"use client"

import { useState, useMemo } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Search, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"

export interface ProjectItem {
  id: string
  projectNo: string
  projectName: string
  baseName: string
  machineCount: number
}

// 模拟项目数据
const MOCK_PROJECTS: ProjectItem[] = [
  { id: "1", projectNo: "101", projectName: "拉普拉斯深圳一期光伏项目", baseName: "拉普拉斯深圳一期", machineCount: 0 },
  { id: "2", projectNo: "102", projectName: "拉普拉斯深圳一期储能项目", baseName: "拉普拉斯深圳一期", machineCount: 0 },
  { id: "3", projectNo: "103", projectName: "拉普拉斯深圳一期测试项目", baseName: "拉普拉斯深圳一期", machineCount: 0 },
  { id: "4", projectNo: "104", projectName: "拉普拉斯深圳一期验证项目", baseName: "拉普拉斯深圳一期", machineCount: 0 },
  { id: "5", projectNo: "999", projectName: "拉普拉斯深圳一期综合项目", baseName: "拉普拉斯深圳一期", machineCount: 0 },
  { id: "6", projectNo: "P2024001", projectName: "上海基地光伏项目", baseName: "上海基地", machineCount: 5 },
  { id: "7", projectNo: "P2024002", projectName: "上海基地储能项目", baseName: "上海基地", machineCount: 3 },
  { id: "8", projectNo: "P2024003", projectName: "北京基地测试项目", baseName: "北京基地", machineCount: 2 },
]

interface ProjectSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (project: ProjectItem) => void
}

export function ProjectSelectDialog({
  open,
  onOpenChange,
  onConfirm,
}: ProjectSelectDialogProps) {
  const [searchProjectNo, setSearchProjectNo] = useState("")
  const [searchProjectName, setSearchProjectName] = useState("")
  const [filterNo, setFilterNo] = useState("")
  const [filterName, setFilterName] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const filteredProjects = useMemo(() => {
    return MOCK_PROJECTS.filter(p => {
      const matchNo = !filterNo || p.projectNo.toLowerCase().includes(filterNo.toLowerCase())
      const matchName = !filterName || p.projectName.toLowerCase().includes(filterName.toLowerCase())
      return matchNo && matchName
    })
  }, [filterNo, filterName])

  const handleSearch = () => {
    setFilterNo(searchProjectNo)
    setFilterName(searchProjectName)
  }

  const handleClear = () => {
    setSearchProjectNo("")
    setSearchProjectName("")
    setFilterNo("")
    setFilterName("")
  }

  const handleConfirm = () => {
    const project = filteredProjects.find(p => p.id === selectedId)
    if (project) {
      onConfirm(project)
      onOpenChange(false)
      setSelectedId(null)
    }
  }

  const handleClose = () => {
    setSelectedId(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl p-0 gap-0" style={{ maxHeight: "80vh" }}>
        <DialogHeader className="px-6 py-4 border-b border-[#e8e8e8]">
          <DialogTitle className="text-base font-medium text-[#262626]">
            请选择 项目号
          </DialogTitle>
        </DialogHeader>

        {/* 搜索区域 */}
        <div className="px-6 py-4 border-b border-[#f0f0f0] bg-[#fafafa]">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#595959] whitespace-nowrap">项目号：</label>
              <input
                className="w-44 h-8 border border-[#d9d9d9] rounded px-3 text-xs focus:border-[#1890ff] outline-none bg-white placeholder:text-[#bfbfbf]"
                placeholder="请输入 项目号"
                value={searchProjectNo}
                onChange={e => setSearchProjectNo(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#595959] whitespace-nowrap">项目名称：</label>
              <input
                className="w-44 h-8 border border-[#d9d9d9] rounded px-3 text-xs focus:border-[#1890ff] outline-none bg-white placeholder:text-[#bfbfbf]"
                placeholder="请输入 项目名称"
                value={searchProjectName}
                onChange={e => setSearchProjectName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={handleSearch}
                className="h-8 px-4 bg-[#1890ff] hover:bg-[#096dd9] text-white text-xs"
              >
                <Search className="w-3.5 h-3.5 mr-1.5" />
                搜索
              </Button>
              <Button
                variant="outline"
                onClick={handleClear}
                className="h-8 px-4 text-xs border-[#d9d9d9] text-[#595959]"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                清空
              </Button>
            </div>
          </div>
        </div>

        {/* 表格 */}
        <div className="overflow-auto flex-1" style={{ maxHeight: "400px" }}>
          <table className="w-full text-sm border-collapse">
            <thead className="sticky top-0 z-10 bg-[#f5f7fa]">
              <tr className="border-b-2 border-[#d9e2ef]">
                <th className="px-4 py-3 text-left font-semibold text-[#262626] text-xs w-12">#</th>
                <th className="px-4 py-3 text-center font-semibold text-[#262626] text-xs">项目号</th>
                <th className="px-4 py-3 text-center font-semibold text-[#262626] text-xs">基地名称</th>
                <th className="px-4 py-3 text-center font-semibold text-[#262626] text-xs">机台数量</th>
              </tr>
            </thead>
            <tbody>
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-xs text-[#8c8c8c]">
                    暂无数据
                  </td>
                </tr>
              ) : (
                filteredProjects.map((project, index) => (
                  <tr
                    key={project.id}
                    onClick={() => setSelectedId(project.id)}
                    className={cn(
                      "border-b border-[#f0f0f0] cursor-pointer transition-colors",
                      selectedId === project.id
                        ? "bg-[#e6f4ff]"
                        : index % 2 === 0
                        ? "bg-white hover:bg-[#f7fbff]"
                        : "bg-[#fafbfc] hover:bg-[#f7fbff]"
                    )}
                  >
                    <td className="px-4 py-3 text-xs text-[#8c8c8c]">{index + 1}</td>
                    <td className="px-4 py-3 text-xs text-center text-[#1890ff] font-medium">{project.projectNo}</td>
                    <td className="px-4 py-3 text-xs text-center text-[#333]">{project.baseName}</td>
                    <td className="px-4 py-3 text-xs text-center text-[#333]">{project.machineCount}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 底部按钮 */}
        <div className="px-6 py-3 border-t border-[#e8e8e8] flex items-center justify-end gap-2">
          <Button variant="outline" onClick={handleClose} className="h-8 px-5 text-xs border-[#d9d9d9] text-[#595959]">
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedId}
            className="h-8 px-5 text-xs bg-[#1890ff] hover:bg-[#096dd9] disabled:opacity-50"
          >
            确定
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
