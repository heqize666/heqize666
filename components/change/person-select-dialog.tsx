"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { X } from "lucide-react"

export interface Person {
  id: string
  employeeId: string
  name: string
  department: string
  position: string
  avatar?: string
}

interface PersonSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  multiple?: boolean
  selected: Person[]
  onConfirm: (persons: Person[]) => void
}

const mockPersons: Person[] = [
  { id: "1", employeeId: "admin", name: "管理员", department: "拉普拉斯集团", position: "" },
  { id: "2", employeeId: "SZ0001", name: "林佳继", department: "集团总经办", position: "董事长兼总经理" },
  { id: "3", employeeId: "SZ0014", name: "林依婷", department: "集团财经线", position: "集团副总裁" },
  { id: "4", employeeId: "SZ0015", name: "朱太荣", department: "光伏结构组", position: "研发总监" },
  { id: "5", employeeId: "SZ0017", name: "曾业", department: "集团实验室", position: "制造高级工程师" },
  { id: "6", employeeId: "SZ0019", name: "谭志强", department: "光伏调试组", position: "调试工程师" },
  { id: "7", employeeId: "SZ0022", name: "许玉钦", department: "机械组", position: "机械工程师" },
  { id: "8", employeeId: "SZ0023", name: "庞爱锁", department: "光伏产品线五", position: "产品总监" },
  { id: "9", employeeId: "SZ0002", name: "刘群", department: "集团供应链线", position: "副董事长兼常务副总经理" },
  { id: "10", employeeId: "SZ0028", name: "刘再福", department: "机械组", position: "机械高级经理" },
  { id: "11", employeeId: "SZ0031", name: "张晓明", department: "研发部", position: "研发工程师" },
  { id: "12", employeeId: "SZ0035", name: "王芳", department: "质量部", position: "质量工程师" },
]

export function PersonSelectDialog({
  open,
  onOpenChange,
  title = "人员选择",
  multiple = true,
  selected,
  onConfirm,
}: PersonSelectDialogProps) {
  const [searchName, setSearchName] = useState("")
  const [searchDept, setSearchDept] = useState("")
  const [searchPosition, setSearchPosition] = useState("")
  const [tempSelected, setTempSelected] = useState<Person[]>(selected)

  // 同步外部selected到内部
  const handleOpen = (open: boolean) => {
    if (open) {
      setTempSelected(selected)
    } else {
      setSearchName("")
      setSearchDept("")
      setSearchPosition("")
    }
    onOpenChange(open)
  }

  const filtered = useMemo(() => {
    return mockPersons.filter(p => {
      const matchName = !searchName || p.name.includes(searchName) || p.employeeId.includes(searchName)
      const matchDept = !searchDept || p.department.includes(searchDept)
      const matchPos = !searchPosition || p.position.includes(searchPosition)
      return matchName && matchDept && matchPos
    })
  }, [searchName, searchDept, searchPosition])

  const isAllSelected = filtered.length > 0 && filtered.every(p => tempSelected.some(s => s.id === p.id))
  const isIndeterminate = filtered.some(p => tempSelected.some(s => s.id === p.id)) && !isAllSelected

  const togglePerson = (person: Person) => {
    if (multiple) {
      setTempSelected(prev =>
        prev.some(p => p.id === person.id)
          ? prev.filter(p => p.id !== person.id)
          : [...prev, person]
      )
    } else {
      setTempSelected([person])
    }
  }

  const toggleAll = () => {
    if (isAllSelected) {
      setTempSelected(prev => prev.filter(p => !filtered.some(f => f.id === p.id)))
    } else {
      const toAdd = filtered.filter(f => !tempSelected.some(s => s.id === f.id))
      setTempSelected(prev => [...prev, ...toAdd])
    }
  }

  const handleSearch = () => {
    // 已通过 useMemo 实时过滤，此处可额外触发请求
  }

  const handleClear = () => {
    setSearchName("")
    setSearchDept("")
    setSearchPosition("")
  }

  const handleConfirm = () => {
    onConfirm(tempSelected)
    handleOpen(false)
  }

  const handleCancel = () => {
    handleOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-3xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 py-4 border-b border-[#e8e8e8]">
          <DialogTitle className="text-base font-medium text-[#262626]">{title}</DialogTitle>
        </DialogHeader>

        {/* 搜索栏 */}
        <div className="px-6 py-3 border-b border-[#f0f0f0] bg-[#fafafa] flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#595959] whitespace-nowrap">姓名:</span>
            <Input
              placeholder="姓名"
              value={searchName}
              onChange={e => setSearchName(e.target.value)}
              className="h-7 text-xs w-28 border-[#d9d9d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#595959] whitespace-nowrap">部门:</span>
            <Input
              placeholder="部门"
              value={searchDept}
              onChange={e => setSearchDept(e.target.value)}
              className="h-7 text-xs w-28 border-[#d9d9d9]"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#595959] whitespace-nowrap">职位:</span>
            <Input
              placeholder="职位"
              value={searchPosition}
              onChange={e => setSearchPosition(e.target.value)}
              className="h-7 text-xs w-28 border-[#d9d9d9]"
            />
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <Button
              size="sm"
              className="h-7 px-3 text-xs bg-[#1677ff] hover:bg-[#0958d9]"
              onClick={handleSearch}
            >
              提交
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-3 text-xs border-[#d9d9d9]"
              onClick={handleClear}
            >
              清空
            </Button>
          </div>
        </div>

        {/* 人员列表 */}
        <div className="overflow-auto" style={{ maxHeight: 420 }}>
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-[#f5f7fa] z-10">
              <tr className="border-b border-[#e8edf3]">
                <th className="w-10 px-3 py-2.5 text-left">
                  {multiple && (
                    <Checkbox
                      checked={isAllSelected}
                      ref={el => {
                        if (el) (el as HTMLButtonElement).dataset.state = isIndeterminate ? "indeterminate" : isAllSelected ? "checked" : "unchecked"
                      }}
                      onCheckedChange={toggleAll}
                      className="h-4 w-4"
                    />
                  )}
                </th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626]">头像</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626]">工号</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626]">姓名</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626]">部门</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626]">职位</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((person, index) => {
                const isChecked = tempSelected.some(s => s.id === person.id)
                return (
                  <tr
                    key={person.id}
                    className={`border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                      isChecked ? "bg-[#e6f4ff]" : index % 2 === 0 ? "bg-white hover:bg-[#f7fbff]" : "bg-[#fafbfc] hover:bg-[#f7fbff]"
                    }`}
                    onClick={() => togglePerson(person)}
                  >
                    <td className="px-3 py-2.5">
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => togglePerson(person)}
                        className="h-4 w-4"
                        onClick={e => e.stopPropagation()}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="w-8 h-8 rounded bg-[#1677ff] flex items-center justify-center text-white font-medium text-sm">
                        {person.name.charAt(0)}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]">{person.employeeId}</td>
                    <td className="px-3 py-2.5 font-medium text-[#262626]">{person.name}</td>
                    <td className="px-3 py-2.5 text-[#595959]">{person.department}</td>
                    <td className="px-3 py-2.5 text-[#595959]">
                      {person.position
                        ? <span className="block truncate max-w-[160px]" title={person.position}>{person.position}</span>
                        : <span className="text-[#bfbfbf]">-</span>
                      }
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-[#bfbfbf]">暂无匹配人员</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 底部按钮 */}
        <div className="px-6 py-3 border-t border-[#e8e8e8] flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" className="h-8 px-4 text-xs" onClick={handleCancel}>
            取消
          </Button>
          <Button
            size="sm"
            className="h-8 px-4 text-xs bg-[#1677ff] hover:bg-[#0958d9]"
            onClick={handleConfirm}
          >
            确定
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
