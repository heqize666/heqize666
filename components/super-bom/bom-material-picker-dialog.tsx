"use client"

import { useState, useMemo } from "react"
import { Search, X } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

// BOM物料行数据结构（对应图中列）
export interface BOMMaterial {
  level: string           // BOM层数，如 0 / .2 / ...3 / ....4
  code: string            // 子项物料编码
  name: string            // 物料名称
  docNo: string           // 关文档号
  spec: string            // 规格型号
  specDesc?: string       // 规格描述
  property: string        // 物料属性：自制/外购/虚拟
  bomVersion?: string     // BOM版本
  dataStatus?: string     // 数据状态：已审核/...
  unit: string            // 单位
  qtyNumerator: number    // 用量分子
  qtyDenominator: number  // 用量分母
  stdQty: number          // 标准用量
  itemType: string        // 子项类型：标准件/虚拟件
  actualQty?: number      // 实际数量
  auxAttr?: string        // 辅助属性
  qtyType?: string        // 用量类型：变动/固定
  isBatch: string         // 是否批次：是/否
  isFixedLoss: string     // 是否固定损耗：是/否
  highlight?: boolean     // 是否高亮（图中黄色行）
}

// ─── 模拟数据（对应 image2） ────────────────────────────────────────────────
const BOM_MATERIAL_LIST: BOMMaterial[] = [
  // ── 配置类物料（用于"配置类物料编码"选择弹窗）
  { level: "0", code: "150101000033",  name: "595-9A热场",          docNo: "YY23-09-26-00", spec: "",              property: "配置类", bomVersion: "150101000", dataStatus: "已审核", unit: "件", qtyNumerator: 1,        qtyDenominator: 1, stdQty: 1,  itemType: "标准件", actualQty: 1,  qtyType: "变动", isBatch: "否", isFixedLoss: "否" },
  { level: "0", code: "300201012466",  name: "595-9A炉胆装配组件",  docNo: "YY23-09-25-05", spec: "",              property: "配置类", bomVersion: "300201012", dataStatus: "已审核", unit: "件", qtyNumerator: 1,        qtyDenominator: 1, stdQty: 1,  itemType: "标准件", actualQty: 1,  qtyType: "变动", isBatch: "否", isFixedLoss: "是" },
  // ── 其他属性物料
  { level: "0",    code: "150101000033", name: "595-9A热场",          docNo: "YY23-09-26-00", spec: "",              property: "自制",  bomVersion: "150101000", dataStatus: "已审核", unit: "件", qtyNumerator: 1,       qtyDenominator: 1, stdQty: 1,       itemType: "标准件", actualQty: 1,       qtyType: "变动", isBatch: "否", isFixedLoss: "否" },
  { level: ".2",   code: "200502000113", name: "595-9A成型炉胆H410",  docNo: "YY23-09-25-01", spec: "",              property: "自制",  bomVersion: "200502000", dataStatus: "已审核", unit: "件", qtyNumerator: 2,       qtyDenominator: 1, stdQty: 2,       itemType: "标准件", actualQty: 2,       qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "...3", code: "400409000152", name: "595-9A电热丝（380-1）",docNo: "YY23-09-26-10", spec: "",              property: "外购",  unit: "件", qtyNumerator: 2,       qtyDenominator: 1, stdQty: 4,       itemType: "标准件", actualQty: 4,       qtyType: "变动", isBatch: "是", isFixedLoss: "否", highlight: true },
  { level: "...3", code: "400409000153", name: "595-9A电热丝（380-2）",docNo: "YY23-09-26-11", spec: "",              property: "外购",  unit: "件", qtyNumerator: 2,       qtyDenominator: 1, stdQty: 4,       itemType: "标准件", actualQty: 4,       qtyType: "变动", isBatch: "是", isFixedLoss: "否", highlight: true },
  { level: "...3", code: "YY22-04-08-02",name: "1350-400大垫块",      docNo: "",              spec: "15*77*80",      property: "特征类",  bomVersion: "YY22-04-0", dataStatus: "已审核", unit: "件", qtyNumerator: 2,       qtyDenominator: 1, stdQty: 4,       itemType: "标准件", actualQty: 4,       qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "....4",code: "YY22-03-17-04",name: "1350-400纤维板",      docNo: "",              spec: "1000*600*T80",   property: "特征类",  bomVersion: "YY22-03-1", dataStatus: "已审核", unit: "件", qtyNumerator: 0.006,   qtyDenominator: 1, stdQty: 0.024,   itemType: "标准件", actualQty: 0.024,   qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: ".....5",code: "300201127647", name: "1350-400 纤维板配方", docNo: "YY25-09-27-00", spec: "",              property: "特征类",  bomVersion: "300201127", dataStatus: "已审核", unit: "件", qtyNumerator: 0.379,   qtyDenominator: 1, stdQty: 0.009096,itemType: "标准件", actualQty: 0.009096,qtyType: "变动", isBatch: "否", isFixedLoss: "是" },
  { level: "......7",code:"550104000008", name: "1260纤维毯",           docNo: "",              spec: "7200*620*门卷状", property: "特征类",  unit: "千克", qtyNumerator: 1.124,   qtyDenominator: 1, stdQty: 0.913,   itemType: "标准件", actualQty: 0.913,   qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "......6",code:"15.02.05.0194",name: "1260纤维棉",           docNo: "",              spec: "XT-S（1100°C煅烧）",property:"特征类",bomVersion:"15.02.05.01",dataStatus:"已审核",unit:"千克",qtyNumerator:20,qtyDenominator:1,stdQty:0.5410,itemType:"标准件",actualQty:0.5410,qtyType:"变动",isBatch:"否",isFixedLoss:"是"},
  { level: "......7",code:"550104000008", name: "1260纤维毯",           docNo: "",              spec: "7200*620*门卷状", property: "外购",  unit: "千克", qtyNumerator: 1.124,   qtyDenominator: 1, stdQty: 0.609,   itemType: "标准件", actualQty: 0.609,   qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "......6",code:"15.02.05.0188",name: "白刚玉粉",             docNo: "",              spec: "GY-200F/（25kg/袋）",property:"外购",unit:"千克",qtyNumerator:10,qtyDenominator:1,stdQty:0.2705,itemType:"标准件",actualQty:0.2705,qtyType:"变动",isBatch:"是",isFixedLoss:"否"},
  { level: "......6",code:"15.02.05.0185",name: "硅溶胶",               docNo: "",              spec: "钠型/JN30",      property: "外购",  unit: "千克", qtyNumerator: 12,      qtyDenominator: 1, stdQty: 0.3246,  itemType: "标准件", actualQty: 0.3246,  qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "......6",code:"15.02.05.0190",name: "淀粉",                 docNo: "",              spec: "阳离子淀粉（Y-CD）",property:"外购", unit: "千克", qtyNumerator: 2.8800,  qtyDenominator: 1, stdQty: 0.0779,  itemType: "标准件", actualQty: 0.0779,  qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "....4", code: "300201002895",name: "单个小垫块固化用硅溶胶",docNo: "YY23-04-24-00", spec: "",              property: "虚拟",  bomVersion: "300201002", dataStatus: "已审核", unit: "件", qtyNumerator: 1,       qtyDenominator: 1, stdQty: 112,     itemType: "标准件", actualQty: 112,     qtyType: "变动", isBatch: "否", isFixedLoss: "是" },
  { level: "...3",  code: "550201000058",name: "55E-RJ-JA30",          docNo: "",              spec: "JA-30-11 JA-表示碱", property:"外购", unit: "千克", qtyNumerator: 0.0020, qtyDenominator: 1, stdQty: 0.224,   itemType: "标准件", actualQty: 0.224,   qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "...3",  code: "300201000057",name: "595系列单个炉胆固化用硅溶胶",docNo:"YY23-07/JN30/YY23-02-",spec:"",property:"虚拟",bomVersion:"300201000",dataStatus:"已审核",unit:"件",qtyNumerator:1,qtyDenominator:1,stdQty:2,itemType:"标准件",actualQty:2,qtyType:"变动",isBatch:"否",isFixedLoss:"是"},
  { level: "....4", code: "550201000058",name: "55E-RJ-JA30",          docNo: "",              spec: "JA-30-11 JA-表示碱",property:"外购", unit: "千克", qtyNumerator: 2.3,     qtyDenominator: 1, stdQty: 4.6,     itemType: "标准件", actualQty: 4.6,     qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: ".2",    code: "200502000516",name: "1260LP-300成型配方",    docNo: "JG-38-02-31",   spec: "",              property: "自制",  bomVersion: "200502005", dataStatus: "已审核", unit: "件", qtyNumerator: 0.113,   qtyDenominator: 1, stdQty: 0.226,   itemType: "标准件", actualQty: 0.226,   qtyType: "变动", isBatch: "否", isFixedLoss: "是" },
  { level: "...4",  code: "200502000512",name: "1260纤维棉（炉胆配方）",docNo: "JG-38-2-20",   spec: "XT-S（粉）",     property: "自制",  bomVersion: "200502005", dataStatus: "已审核", unit: "件", qtyNumerator: 0,       qtyDenominator: 1, stdQty: 28.476,  itemType: "标准件", actualQty: 28.476,  qtyType: "变动", isBatch: "否", isFixedLoss: "是" },
  { level: ".....5",code: "550104000005",name: "1260纤维毯",            docNo: "",              spec: "7200*625*门卷状", property: "外购",  unit: "千克", qtyNumerator: 1.004,   qtyDenominator: 1, stdQty: 28.59,   itemType: "标准件", actualQty: 28.59,   qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "....4", code: "15.02.05.0185",name: "硅溶胶",              docNo: "",              spec: "钠型/JN30",      property: "外购",  unit: "千克", qtyNumerator: 25.2,    qtyDenominator: 1, stdQty: 5.6952,  itemType: "标准件", actualQty: 5.6952,  qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "....4", code: "15.02.05.0190",name: "淀粉",                docNo: "",              spec: "阳离子淀粉（Y-CD）",property:"外购",unit:"千克",qtyNumerator:6.45,qtyDenominator:1,stdQty:1.4577,itemType:"标准件",actualQty:1.4577,qtyType:"变动",isBatch:"是",isFixedLoss:"否"},
  { level: ".2",    code: "200502000114",name: "595-9A成型炉胆H550",   docNo: "YY23-09-25-02", spec: "",              property: "自制",  bomVersion: "200502000", dataStatus: "已审核", unit: "件", qtyNumerator: 4,       qtyDenominator: 1, stdQty: 4,       itemType: "标准件", actualQty: 4,       qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "...3",  code: "400409000154",name: "595-9A电热丝（520-1）",docNo: "YY23-09-26-12", spec: "",              property: "外购",  unit: "件", qtyNumerator: 2,       qtyDenominator: 1, stdQty: 8,       itemType: "标准件", actualQty: 8,       qtyType: "变动", isBatch: "是", isFixedLoss: "否", highlight: true },
  { level: "...3",  code: "400409000155",name: "595-9A电热丝（520-2）",docNo: "YY23-09-26-13", spec: "",              property: "外购",  unit: "件", qtyNumerator: 2,       qtyDenominator: 1, stdQty: 8,       itemType: "标准件", actualQty: 8,       qtyType: "变动", isBatch: "是", isFixedLoss: "否", highlight: true },
  { level: "...3",  code: "YY22-04-08-02",name: "1350-400大垫块",     docNo: "",              spec: "15*77*80",      property: "特征类",  bomVersion: "YY22-04-0", dataStatus: "已审核", unit: "件", qtyNumerator: 2,       qtyDenominator: 1, stdQty: 8,       itemType: "标准件", actualQty: 8,       qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: "....4", code: "YY22-03-17-04",name: "1350-400纤维板",     docNo: "",              spec: "1000*600*T80",  property: "特征类",  bomVersion: "YY22-03-1", dataStatus: "已审核", unit: "件", qtyNumerator: 0.006,   qtyDenominator: 1, stdQty: 0.048,   itemType: "标准件", actualQty: 0.048,   qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
  { level: ".....5",code: "300201127647", name: "1350-400 纤维板配方", docNo: "YY25-09-27-00", spec: "",              property: "特征类",  bomVersion: "300201127", dataStatus: "已审核", unit: "件", qtyNumerator: 0.379,   qtyDenominator: 1, stdQty: 0.018192,itemType: "标准件", actualQty: 0.018192,qtyType: "变动", isBatch: "否", isFixedLoss: "是" },
  { level: "......6",code:"15.02.05.0193",name: "1260纤维棉",          docNo: "",              spec: "XT-S（1100°C煅烧）",property:"自制",bomVersion:"15.02.05.01",dataStatus:"已审核",unit:"千克",qtyNumerator:30,qtyDenominator:1,stdQty:0.5458,itemType:"标准件",actualQty:0.5458,qtyType:"变动",isBatch:"否",isFixedLoss:"是"},
  { level: "......7",code:"550104000008", name: "1260纤维毯",          docNo: "",              spec: "7200*620*门卷状", property: "外购",  unit: "千克", qtyNumerator: 1.124,   qtyDenominator: 1, stdQty: 0.614,   itemType: "标准件", actualQty: 0.614,   qtyType: "变动", isBatch: "是", isFixedLoss: "否" },
]

const COLUMNS = [
  { key: "code",           label: "子项物料编码", width: "w-36" },
  { key: "name",           label: "物料名称",    width: "w-44" },
  { key: "docNo",          label: "关文档号",    width: "w-32" },
  { key: "spec",           label: "规格型号",    width: "w-36" },
  { key: "property",       label: "物料属性",    width: "w-16" },
  { key: "bomVersion",     label: "BOM版本",    width: "w-28" },
  { key: "dataStatus",     label: "数据状态",    width: "w-16" },
  { key: "unit",           label: "单位",       width: "w-12"  },
  { key: "qtyNumerator",   label: "用量分子",    width: "w-20" },
  { key: "qtyDenominator", label: "用量分母",    width: "w-20" },
  { key: "stdQty",         label: "标准用量",    width: "w-24" },
  { key: "itemType",       label: "子项类型",    width: "w-16" },
  { key: "actualQty",      label: "实际数量",    width: "w-20" },
  { key: "qtyType",        label: "用量类型",    width: "w-16" },
  { key: "isBatch",        label: "是否批次",    width: "w-16" },
  { key: "isFixedLoss",    label: "是否固定损耗", width: "w-20" },
]

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  /** 按物料属性过滤，不传则显示全部 */
  filterProperty?: string
  /** 多选模式，默认 false（单选） */
  multiSelect?: boolean
  onConfirm: (items: BOMMaterial[]) => void
}

export function BOMMaterialPickerDialog({ open, onOpenChange, filterProperty, multiSelect = false, onConfirm }: Props) {
  const [codeInput, setCodeInput] = useState("")
  const [nameInput, setNameInput] = useState("")
  const [codeSearch, setCodeSearch] = useState("")
  const [nameSearch, setNameSearch] = useState("")
  // 多选：用 Set 存储选中的 code+idx 唯一键
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set())

  const filtered = useMemo(() => {
    return BOM_MATERIAL_LIST.filter(m => {
      const codeOk = !codeSearch || m.code.includes(codeSearch)
      const nameOk = !nameSearch || m.name.includes(nameSearch)
      const propOk = !filterProperty || m.property === filterProperty
      return codeOk && nameOk && propOk
    })
  }, [codeSearch, nameSearch, filterProperty])

  // 每行 key = `${code}-${idx}`（与渲染保持一致）
  const rowKey = (m: BOMMaterial, idx: number) => `${m.code}-${idx}`

  const toggleRow = (key: string) => {
    if (!multiSelect) {
      setSelectedKeys(new Set([key]))
      return
    }
    setSelectedKeys(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  const selectedItems = useMemo(
    () => filtered.filter((m, idx) => selectedKeys.has(rowKey(m, idx))),
    [filtered, selectedKeys]
  )

  const handleSearch = () => {
    setCodeSearch(codeInput)
    setNameSearch(nameInput)
    setSelectedKeys(new Set())
  }

  const handleReset = () => {
    setCodeInput("")
    setNameInput("")
    setCodeSearch("")
    setNameSearch("")
    setSelectedKeys(new Set())
  }

  const handleConfirm = () => {
    if (selectedItems.length === 0) return
    onConfirm(selectedItems)
    onOpenChange(false)
    handleReset()
  }

  const handleClose = () => {
    onOpenChange(false)
    handleReset()
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0"
        style={{ width: "960px", maxWidth: "96vw", height: "680px", maxHeight: "92vh" }}
      >
        {/* 标题 */}
        <DialogHeader className="px-5 py-3 border-b border-[#f0f0f0] shrink-0">
          <div className="flex items-center justify-between w-full pr-2">
            <DialogTitle className="text-sm font-semibold text-[#262626]">
              选择物料{filterProperty ? `（${filterProperty}）` : ""}
              {multiSelect && <span className="ml-2 text-xs font-normal text-[#1677ff]">支持多选</span>}
            </DialogTitle>
            {multiSelect && selectedKeys.size > 0 && (
              <span className="text-xs text-[#1677ff] bg-[#e6f4ff] border border-[#91caff] rounded px-2 py-0.5">
                已选 {selectedKeys.size} 项
              </span>
            )}
          </div>
        </DialogHeader>

        {/* 搜索栏 */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-[#f0f0f0] bg-[#fafafa] shrink-0 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[#595959] whitespace-nowrap">物料编码：</span>
            <Input
              value={codeInput}
              onChange={e => setCodeInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="请输入物料编码"
              className="h-7 text-xs border-[#dce0e8] w-36"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[#595959] whitespace-nowrap">物料名称：</span>
            <Input
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="请输入物料名称"
              className="h-7 text-xs border-[#dce0e8] w-36"
            />
          </div>
          <Button size="sm" onClick={handleSearch} className="h-7 px-3 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8]">
            <Search className="h-3 w-3 mr-1" />搜索
          </Button>
          <Button size="sm" variant="outline" onClick={handleReset} className="h-7 px-3 text-xs border-[#dce0e8]">
            <X className="h-3 w-3 mr-1" />清空
          </Button>
        </div>

        {/* 表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[11px] border-collapse min-w-max">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#f5f7fa]">
                {/* 多选 checkbox 列 */}
                {multiSelect && (
                  <th className="w-8 px-2 py-2 text-center border-b border-r border-[#e8e8e8]">
                    <input
                      type="checkbox"
                      checked={filtered.length > 0 && filtered.every((m, idx) => selectedKeys.has(rowKey(m, idx)))}
                      onChange={e => {
                        if (e.target.checked) setSelectedKeys(new Set(filtered.map((m, idx) => rowKey(m, idx))))
                        else setSelectedKeys(new Set())
                      }}
                      className="accent-[#1677ff] cursor-pointer"
                    />
                  </th>
                )}
                {/* 序号列 */}
                <th className="w-8 px-2 py-2 text-left font-medium text-[#595959] border-b border-r border-[#e8e8e8] whitespace-nowrap">#</th>
                {COLUMNS.map(col => (
                  <th key={col.key} className={cn(
                    "px-2 py-2 text-left font-medium text-[#595959] border-b border-r border-[#e8e8e8] whitespace-nowrap",
                    col.width
                  )}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="text-center py-12 text-[#aaa]">暂无匹配数据</td>
                </tr>
              ) : (
                filtered.map((m, idx) => {
                  const key = rowKey(m, idx)
                  const isSelected = selectedKeys.has(key)
                  return (
                    <tr
                      key={key}
                      onClick={() => toggleRow(key)}
                      className={cn(
                        "cursor-pointer border-b border-[#f0f0f0] transition-colors",
                        isSelected
                          ? "bg-[#e6f4ff]"
                          : m.highlight
                          ? "bg-[#fffbe6] hover:bg-[#fff7cc]"
                          : "bg-white hover:bg-[#f5f7fa]"
                      )}
                    >
                      {/* 多选 checkbox */}
                      {multiSelect && (
                        <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-center" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleRow(key)}
                            className="accent-[#1677ff] cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#8c8c8c]">{idx + 1}</td>

                      <td className={cn("px-2 py-1.5 border-r border-[#f0f0f0] font-medium whitespace-nowrap", isSelected ? "text-[#1677ff]" : "text-[#1677ff]")}>
                        {m.code}
                      </td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#262626] whitespace-nowrap">{m.name}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#595959]">{m.docNo || "-"}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#595959] max-w-[120px] truncate" title={m.spec}>{m.spec || "-"}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0]">
                        <span className={cn(
                          "px-1.5 py-0.5 rounded text-[10px]",
                          m.property === "外购" ? "bg-[#e6f4ff] text-[#1677ff]" :
                          m.property === "自制" ? "bg-[#f6ffed] text-[#52c41a]" :
                          "bg-[#f9f0ff] text-[#722ed1]"
                        )}>{m.property}</span>
                      </td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#595959]">{m.bomVersion || "-"}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0]">
                        {m.dataStatus
                          ? <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#f6ffed] text-[#52c41a]">{m.dataStatus}</span>
                          : <span className="text-[#ccc]">-</span>}
                      </td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#595959]">{m.unit}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-right text-[#262626]">{m.qtyNumerator}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-right text-[#262626]">{m.qtyDenominator}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-right text-[#262626]">{m.stdQty}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#595959]">{m.itemType}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-right text-[#262626]">{m.actualQty ?? "-"}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-[#595959]">{m.qtyType || "-"}</td>
                      <td className="px-2 py-1.5 border-r border-[#f0f0f0] text-center">
                        <span className={m.isBatch === "是" ? "text-[#52c41a]" : "text-[#8c8c8c]"}>{m.isBatch}</span>
                      </td>
                      <td className="px-2 py-1.5 text-center">
                        <span className={m.isFixedLoss === "是" ? "text-[#52c41a]" : "text-[#8c8c8c]"}>{m.isFixedLoss}</span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部 */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-[#f0f0f0] bg-[#fafafa] shrink-0">
          <span className="text-xs text-[#8c8c8c]">
            共 {filtered.length} 条记录
            {multiSelect && selectedKeys.size > 0 && (
              <span className="ml-2 text-[#1677ff]">已选 {selectedKeys.size} 项</span>
            )}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleClose} className="h-7 px-4 text-xs border-[#dce0e8]">取消</Button>
            <Button
              size="sm"
              disabled={selectedKeys.size === 0}
              onClick={handleConfirm}
              className="h-7 px-4 text-xs bg-[#1677ff] hover:bg-[#0958d9] disabled:opacity-40"
            >
              {multiSelect && selectedKeys.size > 0 ? `确定（${selectedKeys.size}项）` : "确定"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
