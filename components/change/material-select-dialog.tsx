"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Trash2 } from "lucide-react"

export interface MaterialItem {
  id: string
  materialCode: string
  materialName: string
  specModel: string       // 规格型号
  specDesc: string        // 规格说明
  materialAttr: string    // 物料属性
  preferredLib: string    // 优选库
  certLevel: string       // 认证等级
  certStatus: string      // 认证状态
}

// 模拟物料数据
const MOCK_MATERIALS: MaterialItem[] = [
  { id: "1", materialCode: "MAT-001", materialName: "铝合金支架", specModel: "AL6061-T6", specDesc: "厚度2mm，表面阳极氧化", materialAttr: "结构件", preferredLib: "A库", certLevel: "一级", certStatus: "已认证" },
  { id: "2", materialCode: "MAT-002", materialName: "光伏组件框架", specModel: "SZ-FR-001", specDesc: "宽40mm，壁厚1.5mm", materialAttr: "结构件", preferredLib: "A库", certLevel: "一级", certStatus: "已认证" },
  { id: "3", materialCode: "MAT-003", materialName: "连接螺栓M8", specModel: "M8×30-8.8", specDesc: "不锈钢304，镀锌处理", materialAttr: "标准件", preferredLib: "B库", certLevel: "二级", certStatus: "已认证" },
  { id: "4", materialCode: "MAT-004", materialName: "密封胶条", specModel: "EPDM-5×8", specDesc: "EPDM橡胶，耐候性好", materialAttr: "辅材", preferredLib: "B库", certLevel: "二级", certStatus: "审核中" },
  { id: "5", materialCode: "MAT-005", materialName: "汇流箱外壳", specModel: "HLX-A300", specDesc: "IP65防护等级", materialAttr: "电气件", preferredLib: "A库", certLevel: "一级", certStatus: "已认证" },
  { id: "6", materialCode: "MAT-006", materialName: "光伏电缆4mm²", specModel: "PV1-F-4", specDesc: "TUV认证，双绝缘", materialAttr: "电气件", preferredLib: "A库", certLevel: "一级", certStatus: "已认证" },
  { id: "7", materialCode: "MAT-007", materialName: "MC4连接器", specModel: "MC4-30A", specDesc: "额定电流30A，IP67", materialAttr: "电气件", preferredLib: "C库", certLevel: "三级", certStatus: "未认证" },
  { id: "8", materialCode: "MAT-008", materialName: "防水接线盒", specModel: "JX-IP67", specDesc: "ABS材质，IP67防护", materialAttr: "电气件", preferredLib: "B库", certLevel: "二级", certStatus: "已认证" },
]

interface MaterialSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selected?: string[]          // 已选物料编码列表
  onConfirm: (items: MaterialItem[]) => void
}

export function MaterialSelectDialog({
  open,
  onOpenChange,
  selected = [],
  onConfirm,
}: MaterialSelectDialogProps) {
  const [codeInput, setCodeInput] = useState("")
  const [nameInput, setNameInput] = useState("")
  const [searchCode, setSearchCode] = useState("")
  const [searchName, setSearchName] = useState("")
  const [checkedIds, setCheckedIds] = useState<Set<string>>(
    () => new Set(
      MOCK_MATERIALS.filter(m => selected.includes(m.materialCode)).map(m => m.id)
    )
  )

  const filtered = useMemo(() => {
    return MOCK_MATERIALS.filter(m => {
      const codeMatch = !searchCode || m.materialCode.toLowerCase().includes(searchCode.toLowerCase())
      const nameMatch = !searchName || m.materialName.includes(searchName)
      return codeMatch && nameMatch
    })
  }, [searchCode, searchName])

  const handleSearch = () => {
    setSearchCode(codeInput)
    setSearchName(nameInput)
  }

  const handleClear = () => {
    setCodeInput("")
    setNameInput("")
    setSearchCode("")
    setSearchName("")
  }

  const handleToggleAll = () => {
    const allIds = filtered.map(m => m.id)
    const allChecked = allIds.every(id => checkedIds.has(id))
    const next = new Set(checkedIds)
    if (allChecked) {
      allIds.forEach(id => next.delete(id))
    } else {
      allIds.forEach(id => next.add(id))
    }
    setCheckedIds(next)
  }

  const handleToggle = (id: string) => {
    const next = new Set(checkedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setCheckedIds(next)
  }

  const handleClearSelected = () => setCheckedIds(new Set())

  const handleConfirm = () => {
    const items = MOCK_MATERIALS.filter(m => checkedIds.has(m.id))
    onConfirm(items)
    onOpenChange(false)
  }

  const allFilteredChecked = filtered.length > 0 && filtered.every(m => checkedIds.has(m.id))
  const someFilteredChecked = filtered.some(m => checkedIds.has(m.id))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-full flex flex-col gap-0 p-0 max-h-[85vh]">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-[#e8e8e8]">
          <DialogTitle className="text-base font-semibold text-[#262626]">
            请选择 涉及到的物料编码
          </DialogTitle>
        </DialogHeader>

        {/* 搜索区 */}
        <div className="px-6 py-4 border-b border-[#f0f0f0] bg-[#fafafa]">
          <div className="flex items-center gap-6 flex-wrap mb-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#595959] whitespace-nowrap">物料编码：</span>
              <input
                value={codeInput}
                onChange={e => setCodeInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
                placeholder="请输入 物料编码"
                className="w-44 border border-[#d9d9d9] rounded px-3 py-1.5 text-xs focus:border-[#1677ff] focus:outline-none bg-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#595959] whitespace-nowrap">物料名称：</span>
              <input
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
                placeholder="请输入 物料名称"
                className="w-44 border border-[#d9d9d9] rounded px-3 py-1.5 text-xs focus:border-[#1677ff] focus:outline-none bg-white"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSearch}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-[#1677ff] hover:bg-[#0958d9] text-white text-xs rounded transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              搜索
            </button>
            <button
              onClick={handleClear}
              className="flex items-center gap-1.5 px-4 py-1.5 border border-[#d9d9d9] bg-white hover:bg-[#f5f5f5] text-[#595959] text-xs rounded transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              清空
            </button>
          </div>
        </div>

        {/* 已选提示栏 */}
        {checkedIds.size > 0 && (
          <div className="px-6 py-2 bg-[#e6f4ff] border-b border-[#91caff] flex items-center gap-2">
            <span className="text-xs text-[#1677ff]">
              当前表格已选择 <strong>{checkedIds.size}</strong> 项
            </span>
            <button
              onClick={handleClearSelected}
              className="text-xs text-[#1677ff] hover:text-[#0958d9] hover:underline"
            >
              清空
            </button>
          </div>
        )}

        {/* 表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10 bg-[#f5f7fa] border-b-2 border-[#d9e2ef]">
              <tr>
                <th className="w-10 px-3 py-2.5 text-left">
                  <Checkbox
                    checked={allFilteredChecked}
                    data-state={someFilteredChecked && !allFilteredChecked ? "indeterminate" : undefined}
                    onCheckedChange={handleToggleAll}
                    className="h-4 w-4"
                  />
                </th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] w-12">#</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">物料编码</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">物料名称</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">规格型号</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">规格说明</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">物料属性</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">优选库</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">认证等级</th>
                <th className="px-3 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap">认证状态</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-3 py-10 text-center text-[#bfbfbf]">暂无数据</td>
                </tr>
              ) : (
                filtered.map((item, index) => {
                  const checked = checkedIds.has(item.id)
                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleToggle(item.id)}
                      className={`border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                        checked ? "bg-[#e6f4ff]" : index % 2 === 0 ? "bg-white hover:bg-[#f7fbff]" : "bg-[#fafbfc] hover:bg-[#f7fbff]"
                      }`}
                    >
                      <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => handleToggle(item.id)}
                          className="h-4 w-4"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-[#8c8c8c]">{index + 1}</td>
                      <td className="px-3 py-2.5 text-[#1677ff] font-medium whitespace-nowrap">{item.materialCode}</td>
                      <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{item.materialName}</td>
                      <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.specModel}</td>
                      <td className="px-3 py-2.5 text-[#595959] max-w-[160px]">
                        <span className="block truncate" title={item.specDesc}>{item.specDesc}</span>
                      </td>
                      <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.materialAttr}</td>
                      <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.preferredLib}</td>
                      <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.certLevel}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                          item.certStatus === "已认证"
                            ? "bg-[#f6ffed] text-[#52c41a] border border-[#b7eb8f]"
                            : item.certStatus === "审核中"
                            ? "bg-[#fff7e6] text-[#d46b08] border border-[#ffd591]"
                            : "bg-[#f5f5f5] text-[#8c8c8c] border border-[#d9d9d9]"
                        }`}>
                          {item.certStatus}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部操作 */}
        <div className="px-6 py-3 border-t border-[#e8e8e8] flex items-center justify-end gap-2 bg-white shrink-0">
          <button
            onClick={() => onOpenChange(false)}
            className="px-4 py-1.5 border border-[#d9d9d9] bg-white hover:bg-[#f5f5f5] text-[#595959] text-xs rounded transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            className="flex items-center gap-1.5 px-5 py-1.5 bg-[#1677ff] hover:bg-[#0958d9] text-white text-xs rounded transition-colors"
          >
            确定
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
