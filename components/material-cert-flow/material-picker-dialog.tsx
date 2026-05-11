"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Search, Trash2 } from "lucide-react"

// ── 物料数据结构 ─────────────────────────────────────────────────

export interface FlowMaterial {
  code: string        // 物料编码
  name: string        // 物料名称
  spec: string        // 规格型号
  cat1: string        // 一级分类
  cat2: string        // 二级分类
  cat3: string        // 三级分类
  property: string    // 物料属性
  category: string    // 分类
  pnLevel: string     // PN认证等级
  certStatus: string  // 当前认证状态
  preferSelect: string// 优选限选
  stockQty: string    // 库存数量
  stockUnit: string   // 库存单位
  currentLimit: string  // 当前申请上限
  currentApplied: string// 当前累计申请数量
  needSpecial: string   // 是否需要特批
}

// ── 模拟物料数据 ─────────────────────────────────────────────────

export const FLOW_MATERIAL_LIST: FlowMaterial[] = [
  {
    code: "300201133829", name: "升降大板组件(双支撑)", spec: "LXA-9SW-FLAD-A12-C",
    cat1: "虚拟件", cat2: "机械类", cat3: "机械类",
    property: "自制", category: "测试",
    pnLevel: "C", certStatus: "批量阶段", preferSelect: "限选",
    stockQty: "120", stockUnit: "件", currentLimit: "10", currentApplied: "10", needSpecial: "是",
  },
  {
    code: "300201133830", name: "铝合金支架组件", spec: "AL6061-T6-2MM",
    cat1: "结构件", cat2: "机械类", cat3: "金属类",
    property: "外购", category: "标准",
    pnLevel: "A", certStatus: "量产阶段", preferSelect: "优选",
    stockQty: "500", stockUnit: "件", currentLimit: "50", currentApplied: "20", needSpecial: "否",
  },
  {
    code: "300201133831", name: "光伏组件框架", spec: "SZ-FR-001-40MM",
    cat1: "结构件", cat2: "机械类", cat3: "铝型材",
    property: "外购", category: "标准",
    pnLevel: "B", certStatus: "样品阶段", preferSelect: "优选",
    stockQty: "200", stockUnit: "根", currentLimit: "30", currentApplied: "10", needSpecial: "否",
  },
  {
    code: "300201133832", name: "连接螺栓M8×30", spec: "M8×30-8.8-304",
    cat1: "标准件", cat2: "紧固件", cat3: "螺栓",
    property: "外购", category: "标准",
    pnLevel: "C", certStatus: "量产阶段", preferSelect: "优选",
    stockQty: "5000", stockUnit: "个", currentLimit: "500", currentApplied: "200", needSpecial: "否",
  },
  {
    code: "300201133833", name: "密封胶条EPDM", spec: "EPDM-5×8-耐候",
    cat1: "辅材", cat2: "橡胶件", cat3: "密封件",
    property: "外购", category: "非标",
    pnLevel: "B", certStatus: "批量阶段", preferSelect: "优选",
    stockQty: "1000", stockUnit: "米", currentLimit: "200", currentApplied: "50", needSpecial: "否",
  },
  {
    code: "300201133834", name: "汇流箱外壳IP65", spec: "HLX-A300-IP65",
    cat1: "电气件", cat2: "箱体", cat3: "户外箱",
    property: "外购", category: "非标",
    pnLevel: "A", certStatus: "量产阶段", preferSelect: "优选",
    stockQty: "80", stockUnit: "个", currentLimit: "20", currentApplied: "5", needSpecial: "否",
  },
  {
    code: "300201133835", name: "光伏电缆4mm²", spec: "PV1-F-4-TUV",
    cat1: "电气件", cat2: "线缆", cat3: "光伏专用",
    property: "外购", category: "标准",
    pnLevel: "A", certStatus: "量产阶段", preferSelect: "优选",
    stockQty: "3000", stockUnit: "米", currentLimit: "500", currentApplied: "100", needSpecial: "否",
  },
  {
    code: "300201133836", name: "MC4连接器", spec: "MC4-30A-IP67",
    cat1: "电气件", cat2: "连接器", cat3: "直流连接",
    property: "外购", category: "标准",
    pnLevel: "B", certStatus: "样品阶段", preferSelect: "限选",
    stockQty: "2000", stockUnit: "对", currentLimit: "200", currentApplied: "80", needSpecial: "否",
  },
  {
    code: "300201133837", name: "太阳能超白玻璃", spec: "GL-3.2T-透光率91",
    cat1: "原材料", cat2: "玻璃", cat3: "光伏玻璃",
    property: "外购", category: "非标",
    pnLevel: "A", certStatus: "批量阶段", preferSelect: "优选",
    stockQty: "300", stockUnit: "片", currentLimit: "100", currentApplied: "30", needSpecial: "否",
  },
  {
    code: "300201133838", name: "EVA封装胶膜", spec: "EVA-0.5-交联75",
    cat1: "原材料", cat2: "薄膜", cat3: "封装材料",
    property: "外购", category: "标准",
    pnLevel: "B", certStatus: "量产阶段", preferSelect: "优选",
    stockQty: "5000", stockUnit: "m²", currentLimit: "1000", currentApplied: "200", needSpecial: "否",
  },
  {
    code: "300201133839", name: "背板KPF材料", spec: "KPF-0.35-三层复合",
    cat1: "原材料", cat2: "薄膜", cat3: "背板材料",
    property: "外购", category: "标准",
    pnLevel: "C", certStatus: "样品阶段", preferSelect: "限选",
    stockQty: "2000", stockUnit: "m²", currentLimit: "500", currentApplied: "100", needSpecial: "是",
  },
  {
    code: "300201133840", name: "防水接线盒ABS", spec: "JX-IP67-ABS",
    cat1: "电气件", cat2: "接线盒", cat3: "户外防水",
    property: "外购", category: "标准",
    pnLevel: "B", certStatus: "量产阶段", preferSelect: "优选",
    stockQty: "600", stockUnit: "个", currentLimit: "100", currentApplied: "30", needSpecial: "否",
  },
]

// ── 弹窗 Props ────────────────────────────────────────────────────

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  /** 是否允许多选（默认单选） */
  multiSelect?: boolean
  onConfirm: (items: FlowMaterial[]) => void
  /** 按物料属性过滤，如 "配置类"，不传则显示全部 */
  filterProperty?: string
}

// ── 弹窗组件 ─────────────────────────────────────────────────────

export function MaterialPickerDialog({ open, onOpenChange, multiSelect = false, onConfirm, filterProperty }: Props) {
  const [codeInput, setCodeInput] = useState("")
  const [nameInput, setNameInput] = useState("")
  const [searchCode, setSearchCode] = useState("")
  const [searchName, setSearchName] = useState("")
  const [selectedCodes, setSelectedCodes] = useState<string[]>([])

  const filtered = useMemo(() => {
    return FLOW_MATERIAL_LIST.filter(m => {
      const codeOk = !searchCode || m.code.includes(searchCode)
      const nameOk = !searchName || m.name.includes(searchName)
      const propOk = !filterProperty || m.property === filterProperty
      return codeOk && nameOk && propOk
    })
  }, [searchCode, searchName, filterProperty])

  const handleSearch = () => {
    setSearchCode(codeInput)
    setSearchName(nameInput)
  }

  const handleClearSearch = () => {
    setCodeInput("")
    setNameInput("")
    setSearchCode("")
    setSearchName("")
  }

  const toggleOne = (code: string) => {
    if (multiSelect) {
      setSelectedCodes(prev =>
        prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
      )
    } else {
      setSelectedCodes([code])
    }
  }

  const allChecked  = filtered.length > 0 && filtered.every(m => selectedCodes.includes(m.code))
  const someChecked = filtered.some(m => selectedCodes.includes(m.code))

  const toggleAll = () => {
    if (!multiSelect) return
    if (allChecked) {
      setSelectedCodes(prev => prev.filter(c => !filtered.map(m => m.code).includes(c)))
    } else {
      setSelectedCodes(prev => Array.from(new Set([...prev, ...filtered.map(m => m.code)])))
    }
  }

  const handleConfirm = () => {
    const items = FLOW_MATERIAL_LIST.filter(m => selectedCodes.includes(m.code))
    onConfirm(items)
    setSelectedCodes([])
    handleClearSearch()
    onOpenChange(false)
  }

  const handleCancel = () => {
    setSelectedCodes([])
    handleClearSearch()
    onOpenChange(false)
  }

  const certStatusColor = (s: string) => {
    if (s.includes("量产")) return "bg-[#e6fffb] text-[#13c2c2]"
    if (s.includes("批量")) return "bg-[#f6ffed] text-[#52c41a]"
    if (s.includes("样品")) return "bg-[#fff7e6] text-[#fa8c16]"
    return "bg-[#f5f5f5] text-[#8c8c8c]"
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0"
        style={{ width: "900px", maxWidth: "96vw", height: "680px", maxHeight: "92vh" }}
      >
        <DialogHeader className="px-5 py-3 border-b border-[#e8e8e8] flex-shrink-0 bg-white">
          <DialogTitle className="text-sm font-semibold text-[#262626]">
            选择物料{multiSelect ? "（支持多选）" : ""}
          </DialogTitle>
        </DialogHeader>

        {/* 搜索区 */}
        <div className="px-5 py-3 border-b border-[#e8e8e8] bg-[#fafafa] flex-shrink-0">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#595959] whitespace-nowrap">物料编码：</span>
              <input
                value={codeInput}
                onChange={e => setCodeInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
                placeholder="请输入物料编码"
                className="w-40 h-7 border border-[#d9d9d9] rounded px-2 text-xs focus:border-[#1677ff] outline-none bg-white"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#595959] whitespace-nowrap">物料名称：</span>
              <input
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSearch()}
                placeholder="请输入物料名称"
                className="w-40 h-7 border border-[#d9d9d9] rounded px-2 text-xs focus:border-[#1677ff] outline-none bg-white"
              />
            </div>
            <button
              onClick={handleSearch}
              className="h-7 px-3 flex items-center gap-1 bg-[#1677ff] hover:bg-[#0958d9] text-white text-xs rounded transition-colors"
            >
              <Search className="w-3.5 h-3.5" />搜索
            </button>
            <button
              onClick={handleClearSearch}
              className="h-7 px-3 flex items-center gap-1 border border-[#d9d9d9] bg-white hover:bg-[#f5f5f5] text-[#595959] text-xs rounded transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />清空
            </button>
          </div>
        </div>

        {/* 已选提示 */}
        {selectedCodes.length > 0 && (
          <div className="px-5 py-1.5 bg-[#e6f4ff] border-b border-[#91caff] flex items-center gap-2 flex-shrink-0">
            <span className="text-xs text-[#1677ff]">已选 <strong>{selectedCodes.length}</strong> 条</span>
            <button onClick={() => setSelectedCodes([])} className="text-xs text-[#1677ff] hover:underline">清空</button>
          </div>
        )}

        {/* 表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse" style={{ minWidth: 860 }}>
            <thead className="bg-[#f5f7fa] sticky top-0 z-10">
              <tr className="border-b-2 border-[#d9e2ef]">
                {multiSelect && (
                  <th className="w-9 px-2 py-2.5 text-center">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      ref={el => { if (el) el.indeterminate = someChecked && !allChecked }}
                      onChange={toggleAll}
                      className="w-3.5 h-3.5 accent-[#1677ff]"
                    />
                  </th>
                )}
                {!multiSelect && <th className="w-9 px-2 py-2.5 text-center text-[#595959] font-medium">#</th>}
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-32">物料编码</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-36">物料名称</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-36">规格型号</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-20">一级分类</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-20">二级分类</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-20">物料属性</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-20">PN认证等级</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-24">优选限选</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-28">认证状态</th>
                <th className="px-2 py-2.5 text-left font-semibold text-[#262626] whitespace-nowrap w-20">库存数量</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={multiSelect ? 11 : 11} className="px-3 py-10 text-center text-[#bfbfbf] text-xs">
                    暂无匹配数据
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const checked = selectedCodes.includes(item.code)
                  return (
                    <tr
                      key={item.code}
                      onClick={() => toggleOne(item.code)}
                      className={`border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                        checked
                          ? "bg-[#e6f4ff]"
                          : idx % 2 === 0 ? "bg-white hover:bg-[#f5f9ff]" : "bg-[#fafafa] hover:bg-[#f5f9ff]"
                      }`}
                    >
                      {multiSelect ? (
                        <td className="px-2 py-2 text-center" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOne(item.code)}
                            className="w-3.5 h-3.5 accent-[#1677ff]"
                          />
                        </td>
                      ) : (
                        <td className="px-2 py-2 text-center text-[#8c8c8c]">{idx + 1}</td>
                      )}
                      <td className="px-2 py-2 text-[#1677ff] font-medium whitespace-nowrap">{item.code}</td>
                      <td className="px-2 py-2 text-[#262626] whitespace-nowrap">{item.name}</td>
                      <td className="px-2 py-2 text-[#595959] whitespace-nowrap">{item.spec}</td>
                      <td className="px-2 py-2 text-[#595959] whitespace-nowrap">{item.cat1}</td>
                      <td className="px-2 py-2 text-[#595959] whitespace-nowrap">{item.cat2}</td>
                      <td className="px-2 py-2 text-[#595959] whitespace-nowrap">{item.property}</td>
                      <td className="px-2 py-2 text-[#595959] whitespace-nowrap">{item.pnLevel}</td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                          item.preferSelect === "优选"
                            ? "bg-[#f6ffed] text-[#52c41a]"
                            : "bg-[#fff7e6] text-[#fa8c16]"
                        }`}>
                          {item.preferSelect}
                        </span>
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${certStatusColor(item.certStatus)}`}>
                          {item.certStatus}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-[#595959] whitespace-nowrap">
                        {item.stockQty} {item.stockUnit}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部 */}
        <div className="px-5 py-3 border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0 bg-white">
          <span className="text-xs text-[#8c8c8c]">共 {filtered.length} 条记录</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCancel}
              className="h-7 px-4 border border-[#d9d9d9] bg-white hover:bg-[#f5f5f5] text-[#595959] text-xs rounded transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleConfirm}
              disabled={selectedCodes.length === 0}
              className="h-7 px-5 bg-[#1677ff] hover:bg-[#0958d9] disabled:bg-[#d9d9d9] disabled:cursor-not-allowed text-white text-xs rounded transition-colors"
            >
              确定{selectedCodes.length > 0 ? `（${selectedCodes.length}）` : ""}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
