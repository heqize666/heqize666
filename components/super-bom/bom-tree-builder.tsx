"use client"

import { useState, useEffect } from "react"
import {
  Plus, Trash2, ChevronRight, AlertCircle, X,
  Settings2, Layers, Package, Puzzle, Search,
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { BOMChildItem, MaterialAttrType, MaterialAttribute } from "@/lib/super-bom-types"
import { BOMMaterialPickerDialog } from "@/components/super-bom/bom-material-picker-dialog"
import type { BOMMaterial } from "@/components/super-bom/bom-material-picker-dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { useMetadataStore } from "@/lib/metadata-store"

// ─── 节点类型 ─────────────────────────────────────────────────────
export type NodeType = "config" | "feature" | "fixed" | "option"

const TYPE_PREFIX = "__type:"
const TYPE_SUFFIX = "__"

export function getNodeType(item: BOMChildItem): NodeType {
  const m = item.remark?.match(/__type:(\w+)__/)
  if (m) return m[1] as NodeType
  if (item.materialAttr === "配置类") return "config"
  if (item.materialAttr === "特征类") return "feature"
  if (item.materialAttr === "选配料件") return "option"
  // 通过 configAttr 兜底判断
  if (item.configAttr === "可选择" && (item.subItems?.length ?? 0) > 0) return "config"
  if (item.configAttr === "选配") return "option"
  if (item.configAttr === "固定") return "fixed"
  return "fixed"
}
function setNodeType(item: BOMChildItem, type: NodeType): BOMChildItem {
  const remark = (item.remark ?? "").replace(/__type:\w+__/, "")
  return { ...item, remark: `${TYPE_PREFIX}${type}${TYPE_SUFFIX}${remark}` }
}

// ─── 自动生成特征节点编码（唯一） ────────────────────────────────
function genFeatureCode(): string {
  const d = new Date()
  const yyyymmdd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase()
  return `FEAT-${yyyymmdd}-${rand}`
}
const genId = () => `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

// ─── 节点工厂 ─────────────────────────────────────────────────────
function makeConfig(code: string, name: string): BOMChildItem {
  return setNodeType({
    id: genId(), materialCode: code, materialName: name,
    materialAttr: "配置类", specification: "", unit: "件",
    quantity: 1, configAttr: "固定", remark: "", subItems: [],
  }, "config")
}
function makeFeature(name: string): BOMChildItem {
  return setNodeType({
    id: genId(), materialCode: genFeatureCode(), materialName: name,
    materialAttr: "特征类", specification: "", unit: "件",
    quantity: 1, configAttr: "可选择", remark: "", subItems: [],
  }, "feature")
}
function makeFixed(code: string, name: string, qty: number, unit: string, spec = ""): BOMChildItem {
  return setNodeType({
    id: genId(), materialCode: code, materialName: name,
    materialAttr: "外购", specification: spec, unit,
    quantity: qty, configAttr: "固定", remark: "",
  }, "fixed")
}
function makeOption(code: string, name: string, spec: string, qty: number, unit: string): BOMChildItem {
  return setNodeType({
    id: genId(), materialCode: code, materialName: name,
    materialAttr: "选配料件", specification: spec, unit,
    quantity: qty, configAttr: "选配", remark: "",
  }, "option")
}

// ─── 树操作 ───────────────────────────────────────────────────────
function updateInTree(list: BOMChildItem[], id: string, updater: (i: BOMChildItem) => BOMChildItem): BOMChildItem[] {
  return list.map(item => {
    if (item.id === id) return updater(item)
    if (item.subItems?.length) return { ...item, subItems: updateInTree(item.subItems, id, updater) }
    return item
  })
}
function deleteInTree(list: BOMChildItem[], id: string): BOMChildItem[] {
  return list.filter(i => i.id !== id).map(item =>
    item.subItems?.length ? { ...item, subItems: deleteInTree(item.subItems, id) } : item
  )
}
function addChildInTree(list: BOMChildItem[], parentId: string | null, child: BOMChildItem): BOMChildItem[] {
  if (!parentId) return [...list, child]
  return list.map(item => {
    if (item.id === parentId) return { ...item, subItems: [...(item.subItems ?? []), child] }
    if (item.subItems?.length) return { ...item, subItems: addChildInTree(item.subItems, parentId, child) }
    return item
  })
}

// ─── 节点样式 ─────────────────────────────────────────────────────
const NODE_META: Record<NodeType, {
  label: string; icon: typeof Settings2;
  bg: string; text: string; border: string; rowBg: string
}> = {
  config:  { label: "配置项",   icon: Settings2, bg: "bg-[#fff7e6]", text: "text-[#d46b08]", border: "border-[#ffd591]", rowBg: "bg-[#fffdf5]" },
  feature: { label: "特征节点", icon: Layers,    bg: "bg-[#e6f4ff]", text: "text-[#1677ff]", border: "border-[#91caff]", rowBg: "bg-[#f5faff]" },
  fixed:   { label: "固定物料", icon: Package,   bg: "bg-[#f6ffed]", text: "text-[#389e0d]", border: "border-[#b7eb8f]", rowBg: "" },
  option:  { label: "选配料件", icon: Puzzle,    bg: "bg-[#fff0f6]", text: "text-[#c41d7f]", border: "border-[#ffadd2]", rowBg: "" },
}

// ─── 添加弹窗：配置项 ─────────────────────────────────────────────
// ─── 配置项弹窗复用的分类数据（与 create-edit-dialog 一致） ────────
const CFG_CODE_LEVEL1 = [
  { code: "PV",   label: "光伏" },
  { code: "ESS",  label: "储能" },
  { code: "ELEC", label: "电气" },
  { code: "MECH", label: "机械" },
  { code: "OTH",  label: "其他" },
]
const CFG_CODE_LEVEL2: Record<string, { code: string; label: string }[]> = {
  PV:   [{ code: "INV", label: "逆变器" }, { code: "MOD", label: "组件" }, { code: "COMB", label: "汇流箱" }],
  ESS:  [{ code: "BAT", label: "电池包" }, { code: "PCS", label: "储能变流器" }, { code: "BMS", label: "电池管理" }],
  ELEC: [{ code: "CAB", label: "电控柜" }, { code: "PNL", label: "配电盘" }, { code: "CTR", label: "控制器" }],
  MECH: [{ code: "STR", label: "支架" }, { code: "BOX", label: "箱体" }, { code: "CONN", label: "连接件" }],
  OTH:  [{ code: "GEN", label: "通用" }],
}
const CFG_CODE_LEVEL3: Record<string, { code: string; label: string }[]> = {
  INV:  [{ code: "G3", label: "三相系列" }, { code: "G1", label: "单相系列" }, { code: "HYB", label: "混合储能系列" }],
  MOD:  [{ code: "M72", label: "72版型" }, { code: "M60", label: "60版型" }],
  COMB: [{ code: "C16", label: "16路" }, { code: "C8", label: "8路" }],
  BAT:  [{ code: "B1", label: "壁���式" }, { code: "B3", label: "落地式" }],
  PCS:  [{ code: "P50", label: "50kW" }, { code: "P100", label: "100kW" }],
  BMS:  [{ code: "BM1", label: "单簇" }, { code: "BM3", label: "多簇" }],
  CAB:  [{ code: "C1", label: "标准型" }, { code: "C2", label: "防爆型" }],
  PNL:  [{ code: "P1", label: "进线柜" }, { code: "P2", label: "馈线柜" }],
  CTR:  [{ code: "CT1", label: "PLC控制器" }],
  STR:  [{ code: "S1", label: "固定式" }, { code: "S2", label: "跟踪式" }],
  BOX:  [{ code: "X1", label: "户外型" }, { code: "X2", label: "户内型" }],
  CONN: [{ code: "CN1", label: "MC4接头" }],
  GEN:  [{ code: "G1", label: "通用" }],
}
function cfgGenCode(l1: string, l2: string, l3: string) {
  const parts = [l1, l2, l3].filter(Boolean)
  const code = parts.join("-")
  const l1Label = CFG_CODE_LEVEL1.find(x => x.code === l1)?.label ?? l1
  const l2Label = CFG_CODE_LEVEL2[l1]?.find(x => x.code === l2)?.label ?? l2
  const l3Label = CFG_CODE_LEVEL3[l2]?.find(x => x.code === l3)?.label ?? l3
  const name = [l1Label, l2Label, l3Label].filter(Boolean).join("-")
  return { code, name }
}

interface AddConfigDialogProps {
  parentLabel: string
  onConfirm: (code: string, name: string) => void
  onClose: () => void
}
function AddConfigDialog({ parentLabel, onConfirm, onClose }: AddConfigDialogProps) {
  const [l1, setL1] = useState("")
  const [l2, setL2] = useState("")
  const [l3, setL3] = useState("")
  const [autoCode, setAutoCode] = useState("")
  const [matName, setMatName] = useState("")
  const [specModel, setSpecModel] = useState("")
  const [brand, setBrand] = useState("")
  const [material, setMaterial] = useState("")
  const [errors, setErrors] = useState<{ code?: string; name?: string }>({})

  // 分类联动：自动生成编码和名称
  useEffect(() => {
    const { code, name } = cfgGenCode(l1, l2, l3)
    setAutoCode(code)
    if (name) setMatName(name)
    setErrors({})
  }, [l1, l2, l3])

  const l2Options = CFG_CODE_LEVEL2[l1] ?? []
  const l3Options = CFG_CODE_LEVEL3[l2] ?? []

  const handleL1Change = (v: string) => { setL1(v); setL2(""); setL3("") }
  const handleL2Change = (v: string) => { setL2(v); setL3("") }

  const submit = () => {
    const errs: typeof errors = {}
    if (!autoCode.trim()) errs.code = "请先选择分类以自动生成物料编码"
    if (!matName.trim()) errs.name = "配置项名称为必填"
    setErrors(errs)
    if (Object.keys(errs).length) return
    onConfirm(autoCode.trim(), matName.trim())
    onClose()
  }

  const selectCls = (err?: string) =>
    cn("h-8 text-xs border-[#dce0e8]", err && "border-[#ff4d4f]")

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-[620px] max-h-[90vh] flex flex-col">

        {/* 头部 */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f0f0f0] shrink-0">
          <div className="flex items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium",
              NODE_META.config.bg, NODE_META.config.text, NODE_META.config.border)}>
              <Settings2 className="h-3 w-3" />配置项
            </span>
            <span className="text-sm font-semibold text-[#262626]">新增配置项</span>
          </div>
          <button onClick={onClose} className="text-[#bbb] hover:text-[#555]"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* 添加目标提示 */}
          <div className="px-3 py-2 bg-[#fff7e6] border border-[#ffd591] rounded text-[11px] text-[#d46b08]">
            添加到：<span className="font-medium">{parentLabel}</span> 下
          </div>

          {/* 必填说明 */}
          <div className="bg-[#fafafa] border border-[#f0f0f0] rounded p-3 space-y-1 text-[11px] text-[#8c8c8c]">
            <p className="font-medium text-[#555]">必填信息说明</p>
            <p>配置项物料编码用于订单BOM自动生成编码，创建后不可修改。</p>
            <p>配置项下可添加子配置项、特征节点、固定料件，分支最小节点为特征节点��</p>
          </div>

          {/* 三级分类 */}
          <div className="border border-[#e5e9ef] rounded-lg p-4 space-y-3">
            <span className="text-xs font-medium text-[#333]">
              顶级节点物料编码
              <span className="ml-1.5 text-[11px] text-[#aaa] font-normal">（通过分类规则自动生成编码）</span>
              <span className="text-[#ff4d4f] ml-0.5">*</span>
            </span>

            {/* 一级 / 二级 / 三级 */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <span className="block text-[11px] text-[#888] mb-1">一级分类</span>
                <Select value={l1 || "__none__"} onValueChange={v => handleL1Change(v === "__none__" ? "" : v)}>
                  <SelectTrigger className={selectCls()}>
                    <SelectValue placeholder="— 请选择 —" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__" className="text-xs text-[#bbb]">— 请选择 —</SelectItem>
                    {CFG_CODE_LEVEL1.map(x => (
                      <SelectItem key={x.code} value={x.code} className="text-xs">
                        {x.code}　{x.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <span className="block text-[11px] text-[#888] mb-1">二级分类</span>
                <Select value={l2 || "__none__"} onValueChange={v => handleL2Change(v === "__none__" ? "" : v)} disabled={!l1}>
                  <SelectTrigger className={selectCls()}>
                    <SelectValue placeholder="— 请选择 —" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__" className="text-xs text-[#bbb]">— 请选择 —</SelectItem>
                    {l2Options.map(x => (
                      <SelectItem key={x.code} value={x.code} className="text-xs">
                        {x.code}　{x.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <span className="block text-[11px] text-[#888] mb-1">三级分类 / 型号系列</span>
                <Select value={l3 || "__none__"} onValueChange={v => setL3(v === "__none__" ? "" : v)} disabled={!l2}>
                  <SelectTrigger className={selectCls()}>
                    <SelectValue placeholder="— 请选择 —" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__" className="text-xs text-[#bbb]">— 请选择 —</SelectItem>
                    {l3Options.map(x => (
                      <SelectItem key={x.code} value={x.code} className="text-xs">
                        {x.code}　{x.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 生成编码 + 名称 */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] text-[#888] mb-1">生成物料编码（自动）</span>
                <div className={cn(
                  "h-8 px-3 flex items-center rounded border text-xs font-mono",
                  autoCode
                    ? "border-[#d46b08] bg-[#fff7e6] text-[#d46b08] font-semibold"
                    : "border-[#e5e9ef] bg-[#f5f5f5] text-[#bbb]",
                  errors.code && "border-[#ff4d4f] bg-[#fff1f0]"
                )}>
                  {autoCode || "选择分类后自动生成"}
                </div>
                {errors.code && <p className="text-[11px] text-[#ff4d4f] mt-0.5 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.code}</p>}
              </div>
              <div>
                <span className="block text-[11px] text-[#888] mb-1">
                  配置项名称 <span className="text-[#ff4d4f]">*</span>
                  <span className="ml-1 text-[#aaa]">（可手动修改）</span>
                </span>
                <Input
                  value={matName}
                  onChange={e => { setMatName(e.target.value); setErrors(v => ({ ...v, name: "" })) }}
                  placeholder="自动填入，可修改"
                  className={cn("h-8 text-xs border-[#dce0e8]", errors.name && "border-[#ff4d4f]")}
                />
                {errors.name && <p className="text-[11px] text-[#ff4d4f] mt-0.5">{errors.name}</p>}
              </div>
            </div>

            {/* 规格型号 / 品牌 / 材质 */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <span className="block text-[11px] text-[#888] mb-1">规格型号</span>
                <Input value={specModel} onChange={e => setSpecModel(e.target.value)}
                  placeholder="请输入规格型号" className="h-8 text-xs border-[#dce0e8]" />
              </div>
              <div>
                <span className="block text-[11px] text-[#888] mb-1">品牌</span>
                <Input value={brand} onChange={e => setBrand(e.target.value)}
                  placeholder="请输入品牌" className="h-8 text-xs border-[#dce0e8]" />
              </div>
              <div>
                <span className="block text-[11px] text-[#888] mb-1">材质</span>
                <Input value={material} onChange={e => setMaterial(e.target.value)}
                  placeholder="请输入材质" className="h-8 text-xs border-[#dce0e8]" />
              </div>
            </div>
          </div>
        </div>

        {/* 底部操作 */}
        <div className="flex justify-end gap-2 px-5 py-4 border-t border-[#f0f0f0] shrink-0">
          <button onClick={onClose} className="px-4 py-1.5 text-xs border border-[#dce0e8] rounded hover:bg-[#f5f5f5]">取消</button>
          <Button size="sm" onClick={submit} className="h-8 px-5 text-xs bg-[#d46b08] hover:bg-[#b35c06] border-0">
            保存配置项
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── 添加弹窗：特征节点 + 批量选配料件 ───────────────────────────
interface OptionRow { code: string; name: string; spec: string; qty: string; unit: string }
interface AddFeatureDialogProps {
  parentLabel: string
  onConfirm: (featureName: string, options: OptionRow[]) => void
  onClose: () => void
}
function AddFeatureDialog({ parentLabel, onConfirm, onClose }: AddFeatureDialogProps) {
  const [featureName, setFeatureName] = useState("")
  const [nameErr, setNameErr] = useState("")
  const [options, setOptions] = useState<OptionRow[]>([])
  const [optionErrs, setOptionErrs] = useState<number[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)

  const handlePickerConfirm = (items: BOMMaterial[]) => {
    const newRows: OptionRow[] = items.map(m => ({
      code: m.code,
      name: m.name,
      spec: m.spec || "",
      qty: String(m.qtyNumerator || 1),
      unit: m.unit || "件",
    }))
    setOptions(v => [...v, ...newRows])
    setOptionErrs([])
  }

  const addOptionRowManually = () => setOptions(v => [...v, { code: "", name: "", spec: "", qty: "1", unit: "件" }])
  const removeOptionRow = (i: number) => setOptions(v => v.filter((_, idx) => idx !== i))
  const updateOption = (i: number, field: keyof OptionRow, val: string) => {
    setOptions(v => v.map((r, idx) => idx === i ? { ...r, [field]: val } : r))
    setOptionErrs(v => v.filter(x => x !== i))
  }

  const submit = () => {
    let valid = true
    if (!featureName.trim()) { setNameErr("特征节点名称为必填"); valid = false }
    else setNameErr("")
    const errs: number[] = []
    options.forEach((r, i) => {
      if (!r.code.trim() || !r.name.trim()) errs.push(i)
    })
    setOptionErrs(errs)
    if (errs.length) valid = false
    if (!valid) return
    onConfirm(featureName.trim(), options)
    onClose()
  }

  return (
    <>
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-[600px] max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f0f0f0] shrink-0">
          <div className="flex items-center gap-2">
            <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium",
              NODE_META.feature.bg, NODE_META.feature.text, NODE_META.feature.border)}>
              <Layers className="h-3 w-3" />特征节点
            </span>
            <span className="text-sm font-semibold text-[#262626]">新增特征节点</span>
          </div>
          <button onClick={onClose} className="text-[#bbb] hover:text-[#555]"><X className="h-4 w-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="px-3 py-2 bg-[#e6f4ff] border border-[#91caff] rounded text-[11px] text-[#1677ff]">
            添加到：<span className="font-medium">{parentLabel}</span> 下
          </div>

          {/* 特征节点基本信息 */}
          <div className="border border-[#e5e9ef] rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Layers className="h-3.5 w-3.5 text-[#1677ff]" />
              <span className="text-xs font-semibold text-[#333]">特征节点信息</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#888] mb-1">特征节点编码（自动生成，唯一）</label>
                <div className="h-8 flex items-center px-2.5 bg-[#f5f5f5] border border-[#e5e9ef] rounded text-xs text-[#8c8c8c] font-mono">
                  <span className="text-[#aaa] italic">FEAT-YYYYMMDD-XXX（保存时自动生成）</span>
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-[#888] mb-1">特征节点名称 <span className="text-[#ff4d4f]">*</span></label>
                <Input
                  value={featureName}
                  onChange={e => { setFeatureName(e.target.value); setNameErr("") }}
                  placeholder="如：8G内存、500W功率"
                  className={cn("h-8 text-xs border-[#dce0e8]", nameErr && "border-[#ff4d4f]")}
                  autoFocus
                />
                {nameErr && <p className="text-[11px] text-[#ff4d4f] mt-1">{nameErr}</p>}
              </div>
            </div>
            <p className="text-[11px] text-[#8c8c8c]">
              特征节点编码系统自动生成且唯一，名称用于描述配置维度（如型号、容量、功率等）。
            </p>
          </div>

          {/* 选配料件列表 */}
          <div className="border border-[#e5e9ef] rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-[#fff0f6] border-b border-[#ffadd2]">
                <div className="flex items-center gap-2">
                  <Puzzle className="h-3.5 w-3.5 text-[#c41d7f]" />
                  <span className="text-xs font-semibold text-[#c41d7f]">选配料件</span>
                  <span className="text-[11px] text-[#eb85ba]">（特征节点下可添加多个参与选配的料件）</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPickerOpen(true)}
                    className="flex items-center gap-1 h-6 px-2.5 border border-[#ffadd2] rounded text-[11px] text-[#c41d7f] bg-white hover:bg-[#fff0f6] transition-colors font-medium"
                  >
                    <Search className="h-3 w-3" />从物料库选择（多选）
                  </button>
                  <button
                    onClick={addOptionRowManually}
                    className="flex items-center gap-1 h-6 px-2.5 border border-[#ffadd2] rounded text-[11px] text-[#c41d7f] hover:bg-white transition-colors"
                  >
                    <Plus className="h-3 w-3" />手动添加
                  </button>
                </div>
              </div>

            <table className="w-full text-xs">
              <thead className="bg-[#fafafa] border-b border-[#f0f0f0]">
                <tr>
                  <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959] w-[110px]">
                    物料编码 <span className="text-[#ff4d4f]">*</span>
                  </th>
                  <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959]">
                    物料名称 <span className="text-[#ff4d4f]">*</span>
                  </th>
                  <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959] w-[90px]">规格型号</th>
                  <th className="py-2 px-3 text-right text-[11px] font-medium text-[#595959] w-[50px]">用量</th>
                  <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959] w-[44px]">单位</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {options.map((row, i) => (
                  <tr key={i} className={cn(
                    "border-b border-[#f0f0f0] last:border-0",
                    optionErrs.includes(i) && "bg-red-50"
                  )}>
                    <td className="px-1.5 py-1">
                      <Input value={row.code} onChange={e => updateOption(i, "code", e.target.value)}
                        placeholder="物��编码" className={cn("h-7 text-xs border-[#dce0e8]", optionErrs.includes(i) && !row.code && "border-[#ff4d4f]")} />
                    </td>
                    <td className="px-1.5 py-1">
                      <Input value={row.name} onChange={e => updateOption(i, "name", e.target.value)}
                        placeholder="物料名称" className={cn("h-7 text-xs border-[#dce0e8]", optionErrs.includes(i) && !row.name && "border-[#ff4d4f]")} />
                    </td>
                    <td className="px-1.5 py-1">
                      <Input value={row.spec} onChange={e => updateOption(i, "spec", e.target.value)}
                        placeholder="-" className="h-7 text-xs border-[#dce0e8]" />
                    </td>
                    <td className="px-1.5 py-1">
                      <Input value={row.qty} type="number" min="0.01" step="1"
                        onChange={e => updateOption(i, "qty", e.target.value)}
                        className="h-7 text-xs border-[#dce0e8] text-right" />
                    </td>
                    <td className="px-1.5 py-1">
                      <Input value={row.unit} onChange={e => updateOption(i, "unit", e.target.value)}
                        placeholder="件" className="h-7 text-xs border-[#dce0e8]" />
                    </td>
                    <td className="px-1 py-1 text-center">
                      {options.length > 1 && (
                        <button onClick={() => removeOptionRow(i)} className="text-[#d9d9d9] hover:text-[#ff4d4f]">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {optionErrs.length > 0 && (
              <div className="px-3 py-2 bg-red-50 border-t border-red-100 flex items-center gap-1.5 text-[11px] text-[#ff4d4f]">
                <AlertCircle className="h-3 w-3" />高亮行的物料编码和名称为必填
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-[#f0f0f0] shrink-0">
          <button onClick={onClose} className="px-4 py-1.5 text-xs border border-[#dce0e8] rounded hover:bg-[#f5f5f5]">取消</button>
          <Button size="sm" onClick={submit} className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] border-0">
            保存特征节点
          </Button>
        </div>
      </div>
    </div>

    {/* 物料选择器（多选） */}
    <BOMMaterialPickerDialog
      open={pickerOpen}
      onOpenChange={setPickerOpen}
      multiSelect={true}
      onConfirm={handlePickerConfirm}
    />
    </>
  )
}

// ─── 添加弹窗：固定物料（批量） ──────────────────────────────────
interface FixedRow { code: string; name: string; spec: string; qty: string; unit: string }
interface AddFixedDialogProps {
  parentLabel: string
  nodeTypeTarget: "fixed" | "option"
  onConfirm: (rows: FixedRow[]) => void
  onClose: () => void
}
function AddFixedDialog({ parentLabel, nodeTypeTarget, onConfirm, onClose }: AddFixedDialogProps) {
  const [rows, setRows] = useState<FixedRow[]>([{ code: "", name: "", spec: "", qty: "1", unit: "件" }])
  const [errRows, setErrRows] = useState<number[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)

  const meta = nodeTypeTarget === "option" ? NODE_META.option : NODE_META.fixed
  const accentBorder = nodeTypeTarget === "option" ? "border-[#ffadd2]" : "border-[#b7eb8f]"
  const accentText   = nodeTypeTarget === "option" ? "text-[#c41d7f]" : "text-[#389e0d]"
  const accentHover  = nodeTypeTarget === "option" ? "hover:bg-[#fff0f6]" : "hover:bg-[#f6ffed]"
  const saveBg       = nodeTypeTarget === "option" ? "bg-[#c41d7f] hover:bg-[#9a0e60]" : "bg-[#389e0d] hover:bg-[#2a7a09]"

  const updateRow = (i: number, field: keyof FixedRow, val: string) =>
    setRows(prev => prev.map((r, idx) => idx === i ? { ...r, [field]: val } : r))

  const addRowManually = () =>
    setRows(prev => [...prev, { code: "", name: "", spec: "", qty: "1", unit: "件" }])

  const removeRow = (i: number) =>
    setRows(prev => prev.filter((_, idx) => idx !== i))

  const handlePickerConfirm = (items: BOMMaterial[]) => {
    if (!items.length) return
    const newRows = items.map(m => ({
      code: m.code,
      name: m.name,
      spec: m.spec || "",
      qty: "1",
      unit: m.unit || "件",
    }))
    // 如果只有一个空行，替换；否则追加
    setRows(prev => {
      const hasEmpty = prev.length === 1 && !prev[0].code && !prev[0].name
      return hasEmpty ? newRows : [...prev, ...newRows]
    })
    setErrRows([])
  }

  const submit = () => {
    const errs = rows.reduce<number[]>((acc, r, i) => {
      if (!r.code.trim() || !r.name.trim()) acc.push(i)
      return acc
    }, [])
    setErrRows(errs)
    if (errs.length) return
    onConfirm(rows)
    onClose()
  }

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        <div className="absolute inset-0 bg-black/30" onClick={onClose} />
        <div className="relative bg-white rounded-xl shadow-2xl w-[640px] max-h-[85vh] flex flex-col">
          {/* 弹窗头部 */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#f0f0f0] shrink-0">
            <div className="flex items-center gap-2">
              <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium",
                meta.bg, meta.text, meta.border)}>
                {nodeTypeTarget === "option" ? <Puzzle className="h-3 w-3" /> : <Package className="h-3 w-3" />}
                {meta.label}
              </span>
              <span className="text-sm font-semibold text-[#262626]">���增{meta.label}</span>
            </div>
            <button onClick={onClose} className="text-[#bbb] hover:text-[#555]"><X className="h-4 w-4" /></button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {/* 添加���标提示 */}
            <div className={cn("px-3 py-2 rounded text-[11px] border", meta.bg, meta.border, meta.text)}>
              添加到：<span className="font-medium">{parentLabel}</span> 下
            </div>

            {/* 物料批量表格区 */}
            <div className="border border-[#e5e9ef] rounded-lg overflow-hidden">
              {/* 区块头：标题 + 操作按钮 */}
              <div className={cn(
                "flex items-center justify-between px-4 py-2.5 border-b",
                nodeTypeTarget === "option"
                  ? "bg-[#fff0f6] border-[#ffadd2]"
                  : "bg-[#f6ffed] border-[#b7eb8f]"
              )}>
                <div className="flex items-center gap-2">
                  {nodeTypeTarget === "option"
                    ? <Puzzle className="h-3.5 w-3.5 text-[#c41d7f]" />
                    : <Package className="h-3.5 w-3.5 text-[#389e0d]" />}
                  <span className={cn("text-xs font-semibold", accentText)}>{meta.label}列表</span>
                  <span className="text-[11px] text-[#8c8c8c]">（可批量从物料库选择或手动输入）</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPickerOpen(true)}
                    className={cn(
                      "flex items-center gap-1 h-6 px-2.5 border rounded text-[11px] bg-white font-medium transition-colors",
                      accentBorder, accentText, accentHover
                    )}
                  >
                    <Search className="h-3 w-3" />从物料库选择（多选）
                  </button>
                  <button
                    onClick={addRowManually}
                    className={cn(
                      "flex items-center gap-1 h-6 px-2.5 border rounded text-[11px] transition-colors",
                      accentBorder, accentText, accentHover
                    )}
                  >
                    <Plus className="h-3 w-3" />手动添加
                  </button>
                </div>
              </div>

              {/* 表格 */}
              <table className="w-full text-xs">
                <thead className="bg-[#fafafa] border-b border-[#f0f0f0]">
                  <tr>
                    <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959] w-[120px]">
                      物料编码 <span className="text-[#ff4d4f]">*</span>
                    </th>
                    <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959]">
                      物料名称 <span className="text-[#ff4d4f]">*</span>
                    </th>
                    <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959] w-[100px]">规格型号</th>
                    <th className="py-2 px-3 text-right text-[11px] font-medium text-[#595959] w-[56px]">用量</th>
                    <th className="py-2 px-3 text-left text-[11px] font-medium text-[#595959] w-[48px]">单位</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className={cn(
                      "border-b border-[#f0f0f0] last:border-0",
                      errRows.includes(i) && "bg-red-50"
                    )}>
                      <td className="px-1.5 py-1">
                        <Input
                          value={row.code}
                          onChange={e => updateRow(i, "code", e.target.value)}
                          placeholder="物料编码"
                          className={cn("h-7 text-xs border-[#dce0e8]", errRows.includes(i) && !row.code && "border-[#ff4d4f]")}
                        />
                      </td>
                      <td className="px-1.5 py-1">
                        <Input
                          value={row.name}
                          onChange={e => updateRow(i, "name", e.target.value)}
                          placeholder="物料名称"
                          className={cn("h-7 text-xs border-[#dce0e8]", errRows.includes(i) && !row.name && "border-[#ff4d4f]")}
                        />
                      </td>
                      <td className="px-1.5 py-1">
                        <Input
                          value={row.spec}
                          onChange={e => updateRow(i, "spec", e.target.value)}
                          placeholder="-"
                          className="h-7 text-xs border-[#dce0e8]"
                        />
                      </td>
                      <td className="px-1.5 py-1">
                        <Input
                          value={row.qty}
                          type="number"
                          min="0.01"
                          step="1"
                          onChange={e => updateRow(i, "qty", e.target.value)}
                          className="h-7 text-xs border-[#dce0e8] text-right"
                        />
                      </td>
                      <td className="px-1.5 py-1">
                        <Input
                          value={row.unit}
                          onChange={e => updateRow(i, "unit", e.target.value)}
                          placeholder="件"
                          className="h-7 text-xs border-[#dce0e8]"
                        />
                      </td>
                      <td className="px-1 py-1 text-center">
                        {rows.length > 1 && (
                          <button onClick={() => removeRow(i)} className="text-[#d9d9d9] hover:text-[#ff4d4f]">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {errRows.length > 0 && (
                <div className="px-3 py-2 bg-red-50 border-t border-red-100 flex items-center gap-1.5 text-[11px] text-[#ff4d4f]">
                  <AlertCircle className="h-3 w-3" />高亮行的物料编码和名称为必填
                </div>
              )}
            </div>
          </div>

          {/* 底部操作栏 */}
          <div className="flex items-center justify-between px-5 py-4 border-t border-[#f0f0f0] shrink-0">
            <span className="text-[11px] text-[#8c8c8c]">共 {rows.length} 条物料</span>
            <div className="flex gap-2">
              <button onClick={onClose} className="px-4 py-1.5 text-xs border border-[#dce0e8] rounded hover:bg-[#f5f5f5]">取消</button>
              <Button size="sm" onClick={submit} className={cn("h-8 px-5 text-xs border-0", saveBg)}>
                保存{meta.label}（{rows.length} 条）
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 物料选择器（多选） */}
      <BOMMaterialPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        multiSelect={true}
        onConfirm={handlePickerConfirm}
      />
    </>
  )
}

// ─── 弹窗状态管理 ────────────────────────────────────────������──────
type DialogState =
  | { type: "none" }
  | { type: "config";  parentId: string | null; parentLabel: string }
  | { type: "feature"; parentId: string;        parentLabel: string }
  | { type: "fixed";   parentId: string | null; parentLabel: string }
  | { type: "option";  parentId: string;        parentLabel: string }

// ─── 元数据驱动的属性内联编辑行 ───────────────────────────────────
interface AttrEditRowProps {
  attrs: MaterialAttribute[]
  depth: number
  onUpdateAttr: (idx: number, field: "key" | "value", val: string) => void
  onDeleteAttr: (idx: number) => void
  onAddAttr: () => void
}

function AttrEditRow({ attrs, depth, onUpdateAttr, onDeleteAttr, onAddAttr }: AttrEditRowProps) {
  const { definitions, getValuesForKey } = useMetadataStore()
  const activeKeys = definitions.filter(d => d.isActive).sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <tr className="border-b border-[#f5f0ff] bg-[#fdf5ff]">
      <td colSpan={9} className="px-0 py-0">
        <div className="flex flex-wrap gap-2 px-4 py-2 items-start" style={{ paddingLeft: depth * 20 + 32 }}>
          <span className="text-[10px] text-[#c41d7f] font-medium mt-1.5 shrink-0">物料属性：</span>
          {attrs.map((a, ai) => {
            const def = definitions.find(d => d.key === a.key)
            const valueOptions = a.key ? getValuesForKey(a.key) : []
            const isFree = def?.valueType === "free" || !def

            return (
              <div key={ai} className="flex items-center gap-1">
                {/* 属性键下拉（来自元数据） */}
                <select
                  value={a.key}
                  onChange={e => onUpdateAttr(ai, "key", e.target.value)}
                  className="h-6 text-[11px] border border-[#ffadd2] rounded px-1 bg-white outline-none focus:border-[#c41d7f] text-[#595959] cursor-pointer"
                  style={{ minWidth: a.key ? `${Math.max(48, a.key.length * 9)}px` : "72px", maxWidth: "100px" }}
                >
                  <option value="">选择属性</option>
                  {activeKeys.map(k => (
                    <option key={k.id} value={k.key}>{k.key}</option>
                  ))}
                  {/* 如果当前键不在元数据中，保留显示 */}
                  {a.key && !activeKeys.some(k => k.key === a.key) && (
                    <option value={a.key}>{a.key}</option>
                  )}
                </select>

                <span className="text-[10px] text-[#bbb]">=</span>

                {/* 属性值：枚举类型用select，free类型用input */}
                {isFree || valueOptions.length === 0 ? (
                  <input
                    value={a.value}
                    onChange={e => onUpdateAttr(ai, "value", e.target.value)}
                    placeholder="输入值"
                    className="h-6 w-20 text-[11px] border border-[#ffadd2] rounded px-1.5 bg-white outline-none focus:border-[#c41d7f] text-[#595959]"
                  />
                ) : (
                  <select
                    value={a.value}
                    onChange={e => onUpdateAttr(ai, "value", e.target.value)}
                    className="h-6 text-[11px] border border-[#ffadd2] rounded px-1 bg-white outline-none focus:border-[#c41d7f] text-[#595959] cursor-pointer"
                    style={{ minWidth: a.value ? `${Math.max(56, a.value.length * 9)}px` : "80px", maxWidth: "120px" }}
                  >
                    <option value="">选择值</option>
                    {valueOptions.map(v => (
                      <option key={v.id} value={v.value}>{v.value}</option>
                    ))}
                    {/* 如果当前值不在枚举中，保留显示 */}
                    {a.value && !valueOptions.some(v => v.value === a.value) && (
                      <option value={a.value}>{a.value}</option>
                    )}
                  </select>
                )}

                <button onClick={() => onDeleteAttr(ai)} className="text-[#ddd] hover:text-[#ff4d4f] transition-colors">
                  <X className="h-3 w-3" />
                </button>
              </div>
            )
          })}
          <button
            onClick={onAddAttr}
            className="h-6 px-2 text-[10px] border border-dashed border-[#c41d7f] text-[#c41d7f] rounded hover:bg-[#fff0f6] flex items-center gap-0.5"
          >
            <Plus className="h-2.5 w-2.5" />再加属性
          </button>
        </div>
      </td>
    </tr>
  )
}

// ─── 树行组件 ─────────────────────────────────────────────────────
interface TreeRowProps {
  item: BOMChildItem
  nodeType: NodeType
  depth: number
  allItems: BOMChildItem[]
  onChange: (items: BOMChildItem[]) => void
  onOpenDialog: (state: DialogState) => void
  /** 父节点竖线占位：每一层是否需要继续画竖线 */
  parentLines?: boolean[]
  /** 是否是父节点的最后一个子节点 */
  isLast?: boolean
}

// 缩进宽度（每层）
const INDENT = 24

function TreeRow({
  item, nodeType, depth, allItems, onChange, onOpenDialog,
  parentLines = [], isLast = true,
}: TreeRowProps) {
  const [expanded, setExpanded] = useState(true)
  const children = item.subItems ?? []
  const meta = NODE_META[nodeType]
  const isLeaf = nodeType === "fixed" || nodeType === "option"
  const isOption = nodeType === "option"
  const attrs: MaterialAttribute[] = item.attributes ?? []
  const hasChildren = children.length > 0

  const handleDelete = () => onChange(deleteInTree(allItems, item.id))
  const handleQtyChange = (val: number) =>
    onChange(updateInTree(allItems, item.id, i => ({ ...i, quantity: val })))

  const handleAddAttr = () => {
    onChange(updateInTree(allItems, item.id, i => ({
      ...i,
      attributes: [...(i.attributes ?? []), { key: "", value: "" }],
    })))
  }
  const handleUpdateAttr = (attrIdx: number, field: "key" | "value", val: string) => {
    onChange(updateInTree(allItems, item.id, i => ({
      ...i,
      attributes: (i.attributes ?? []).map((a, ai) => ai === attrIdx ? { ...a, [field]: val } : a),
    })))
  }
  const handleDeleteAttr = (attrIdx: number) => {
    onChange(updateInTree(allItems, item.id, i => ({
      ...i,
      attributes: (i.attributes ?? []).filter((_, ai) => ai !== attrIdx),
    })))
  }

  const displayName = item.materialName || (
    nodeType === "config"  ? "（未命名配置项）" :
    nodeType === "feature" ? "（未命名特征节点）" :
    nodeType === "option"  ? "（未命名选配料件）" : "（未命名物料）"
  )
  const label = item.materialName || (nodeType === "config" ? "顶级节点" : "本节点")

  // 行背景：配置项淡黄，特征节点淡蓝，其余无背景
  const rowBg =
    nodeType === "config"  ? "bg-[#fffdf5]" :
    nodeType === "feature" ? "bg-[#f5faff]" : ""

  // 子节点传递的 parentLines：当前层如果不是最后一个，需要继续画竖线
  const childParentLines = [...parentLines, !isLast]

  return (
    <>
      <tr className={cn(
        "border-b border-[#f0f0f0] group transition-colors hover:bg-[#fafcff]",
        rowBg,
      )}>

        {/* 展开/收起 + 缩进连接线 */}
        <td className="py-0 px-0 w-8 relative" style={{ minWidth: 32 }}>
          <div className="flex items-center h-full py-2">
            {hasChildren ? (
              <button
                onClick={() => setExpanded(e => !e)}
                className="w-5 h-5 flex items-center justify-center text-[#8c8c8c] hover:text-[#1677ff] transition-colors"
              >
                <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-90")} />
              </button>
            ) : (
              <span className="w-5 h-5" />
            )}
          </div>
        </td>

        {/* 类型标签（含缩进+连接线） */}
        <td className="w-[120px] px-0 py-2">
          <div className="flex items-center" style={{ paddingLeft: depth * INDENT }}>
            {/* 连接线区域 */}
            {depth > 0 && (
              <div className="relative flex items-center shrink-0" style={{ width: INDENT, height: 36 }}>
                {/* 来自祖先的继续竖线 */}
                {parentLines.map((show, li) => show ? (
                  <span
                    key={li}
                    className="absolute border-l border-dashed border-[#d9d9d9]"
                    style={{ left: li * INDENT + 10, top: 0, bottom: 0 }}
                  />
                ) : null)}
                {/* 本节点的 L 形连接线：竖线（上半）+ 横线 */}
                <span
                  className="absolute border-l border-dashed border-[#d9d9d9]"
                  style={{ left: (depth - 1) * INDENT + 10, top: 0, bottom: isLast ? "50%" : 0 }}
                />
                <span
                  className="absolute border-t border-dashed border-[#d9d9d9]"
                  style={{ left: (depth - 1) * INDENT + 10, width: 10, top: "50%" }}
                />
              </div>
            )}

            <span className={cn(
              "inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium whitespace-nowrap",
              meta.bg, meta.text, meta.border,
            )}>
              <meta.icon className="h-2.5 w-2.5" />
              {meta.label}
            </span>
          </div>
        </td>

        {/* 编码 */}
        <td className="w-[140px] px-2 py-2">
          <span className={cn(
            "block text-[11px] font-mono truncate",
            item.materialCode ? "text-[#1677ff]" : "text-[#d9d9d9] italic",
          )}>
            {item.materialCode || "—"}
          </span>
          {nodeType === "feature" && (
            <span className="text-[9px] text-[#bfbfbf]">自动生成</span>
          )}
        </td>

        {/* 名称 */}
        <td className="px-2 py-2 min-w-[140px]">
          <span className={cn("text-xs", item.materialName ? "text-[#262626]" : "text-[#bfbfbf] italic")}>
            {displayName}
          </span>
        </td>

        {/* 用量（仅叶子节点） */}
        <td className="w-[64px] px-2 py-2 text-right">
          {isLeaf ? (
            <input
              type="number" min={0} step={1}
              value={item.quantity}
              onChange={e => handleQtyChange(Number(e.target.value))}
              className="w-full h-7 text-xs text-right border border-transparent hover:border-[#dce0e8] focus:border-[#1677ff] rounded px-1.5 bg-transparent outline-none"
            />
          ) : <span className="text-[#d9d9d9] text-xs">—</span>}
        </td>

        {/* 单位 */}
        <td className="w-[44px] px-2 py-2 text-[11px] text-[#595959]">
          {isLeaf ? item.unit || "件" : <span className="text-[#d9d9d9]">—</span>}
        </td>

        {/* 物料属性（仅选配料件） */}
        <td className="px-2 py-2 min-w-[120px]">
          {isOption ? (
            <div className="flex flex-wrap gap-1 items-center">
              {attrs.map((a, i) => a.key && a.value ? (
                <span key={i} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#f0f7ff] border border-[#91caff] text-[10px] text-[#1677ff]">
                  {a.key}={a.value}
                </span>
              ) : null)}
              <button
                onClick={handleAddAttr}
                className="inline-flex items-center gap-0.5 h-5 px-1.5 rounded border border-dashed border-[#c41d7f] text-[10px] text-[#c41d7f] hover:bg-[#fff0f6]"
              >
                <Plus className="h-2 w-2" />属性
              </button>
            </div>
          ) : <span className="text-[#e8e8e8] text-[11px]">—</span>}
        </td>

        {/* 操作按钮 */}
        <td className="px-2 py-2">
          <div className="flex items-center gap-1 flex-wrap">
            {nodeType === "config" && (<>
              <button
                onClick={() => onOpenDialog({ type: "config", parentId: item.id, parentLabel: label })}
                className="flex items-center gap-0.5 h-6 px-1.5 rounded text-[10px] text-[#d46b08] border border-[#ffd591] hover:bg-[#fff7e6] whitespace-nowrap"
              >
                <Plus className="h-2.5 w-2.5" />子配置项
              </button>
              <button
                onClick={() => onOpenDialog({ type: "feature", parentId: item.id, parentLabel: label })}
                className="flex items-center gap-0.5 h-6 px-1.5 rounded text-[10px] text-[#1677ff] border border-[#91caff] hover:bg-[#e6f4ff] whitespace-nowrap"
              >
                <Plus className="h-2.5 w-2.5" />特征节点
              </button>
              <button
                onClick={() => onOpenDialog({ type: "fixed", parentId: item.id, parentLabel: label })}
                className="flex items-center gap-0.5 h-6 px-1.5 rounded text-[10px] text-[#389e0d] border border-[#b7eb8f] hover:bg-[#f6ffed] whitespace-nowrap"
              >
                <Plus className="h-2.5 w-2.5" />固定料件
              </button>
            </>)}
            {nodeType === "feature" && (
              <button
                onClick={() => onOpenDialog({ type: "option", parentId: item.id, parentLabel: label })}
                className="flex items-center gap-0.5 h-6 px-1.5 rounded text-[10px] text-[#c41d7f] border border-[#ffadd2] hover:bg-[#fff0f6] whitespace-nowrap"
              >
                <Plus className="h-2.5 w-2.5" />选配料件
              </button>
            )}
          </div>
        </td>

        {/* 删除 */}
        <td className="w-8 px-0 py-2 text-center">
          <button
            onClick={handleDelete}
            className="text-[#d9d9d9] hover:text-[#ff4d4f] opacity-0 group-hover:opacity-100 transition-all"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </td>
      </tr>

      {/* 选配料件属性内联编辑行 */}
      {isOption && attrs.length > 0 && (
        <AttrEditRow
          attrs={attrs}
          depth={depth}
          onUpdateAttr={handleUpdateAttr}
          onDeleteAttr={handleDeleteAttr}
          onAddAttr={handleAddAttr}
        />
      )}

      {/* 递归子节点 */}
      {expanded && children.map((child, idx) => (
        <TreeRow
          key={child.id}
          item={child}
          nodeType={getNodeType(child)}
          depth={depth + 1}
          allItems={allItems}
          onChange={onChange}
          onOpenDialog={onOpenDialog}
          parentLines={childParentLines}
          isLast={idx === children.length - 1}
        />
      ))}
    </>
  )
}

// ─── 主组件 ──────────────────────────────────────────────────────
interface BOMTreeBuilderProps {
  items: BOMChildItem[]
  topMaterialCode: string
  topMaterialName: string
  onChange: (items: BOMChildItem[]) => void
  onPickMaterial?: (itemId: string) => void
}

export function BOMTreeBuilder({ items, topMaterialCode, topMaterialName, onChange }: BOMTreeBuilderProps) {
  const [dialog, setDialog] = useState<DialogState>({ type: "none" })

  const hasConfigNode = items.some(i => getNodeType(i) === "config")
  const topLabel = topMaterialName || topMaterialCode || "顶级节点"

  // ── 弹窗确认回调 ──
  const handleAddConfig = (parentId: string | null, code: string, name: string) => {
    onChange(addChildInTree(items, parentId, makeConfig(code, name)))
  }
  const handleAddFeature = (parentId: string | null, featureName: string, options: OptionRow[]) => {
    const featureNode = makeFeature(featureName)
    const withOptions: BOMChildItem = {
      ...featureNode,
      subItems: options.map(r => makeOption(r.code, r.name, r.spec, Number(r.qty) || 1, r.unit || "件")),
    }
    onChange(addChildInTree(items, parentId, withOptions))
  }
  const handleAddFixed = (parentId: string | null, rows: FixedRow[]) => {
    let current = items
    for (const r of rows) {
      current = addChildInTree(current, parentId, makeFixed(r.code.trim(), r.name.trim(), Number(r.qty) || 1, r.unit.trim() || "件", r.spec.trim()))
    }
    onChange(current)
  }
  const handleAddOption = (parentId: string, code: string, name: string, qty: number, unit: string) => {
    onChange(addChildInTree(items, parentId, makeOption(code, name, "", qty, unit)))
  }

  const openDialog = (state: DialogState) => setDialog(state)
  const closeDialog = () => setDialog({ type: "none" })

  return (
    <div className="flex flex-col h-full">
      {/* 顶部工具栏 */}
      <div className="px-4 py-2.5 border-b border-[#f0f0f0] bg-[#fafafa] flex items-center justify-between shrink-0 gap-3 flex-wrap">
        {/* 顶级节点信息展示 */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-white border border-[#e5e9ef] rounded text-xs font-medium text-[#262626] shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#1677ff] shrink-0" />
            顶级节点
          </span>
          {topMaterialCode && (
            <span className="text-[11px] font-mono text-[#1677ff] shrink-0">{topMaterialCode}</span>
          )}
          {topMaterialName && (
            <span className="text-[11px] text-[#8c8c8c] truncate">{topMaterialName}</span>
          )}
        </div>

        {/* 顶级添加按钮 */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => openDialog({ type: "config", parentId: null, parentLabel: topLabel })}
            className="flex items-center gap-1 h-7 px-3 border border-[#ffd591] rounded text-xs text-[#d46b08] bg-[#fff7e6] hover:bg-[#fff1cc] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /><Settings2 className="h-3 w-3" />添加配置项
          </button>
          <button
            onClick={() => openDialog({ type: "feature", parentId: "ROOT", parentLabel: topLabel })}
            className="flex items-center gap-1 h-7 px-3 border border-[#91caff] rounded text-xs text-[#1677ff] bg-[#e6f4ff] hover:bg-[#d6ecff] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /><Layers className="h-3 w-3" />添加特征节点
          </button>
          <button
            onClick={() => openDialog({ type: "fixed", parentId: null, parentLabel: topLabel })}
            className="flex items-center gap-1 h-7 px-3 border border-[#b7eb8f] rounded text-xs text-[#389e0d] bg-[#f6ffed] hover:bg-[#edfcd8] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /><Package className="h-3 w-3" />添加固定物料
          </button>
        </div>
      </div>

      {/* 结构校验提示 */}
      {items.length > 0 && !hasConfigNode && (
        <div className="mx-4 mt-2 shrink-0 flex items-center gap-2 px-3 py-2 bg-[#fff7e6] border border-[#ffd591] rounded text-xs text-[#d46b08]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          顶级节点下必须至少存在一个配置项节点，否则无法保存并发布
        </div>
      )}

      {/* 图例 */}
      <div className="px-4 pt-2 pb-1 flex items-center gap-4 flex-wrap shrink-0">
        {(Object.entries(NODE_META) as [NodeType, typeof NODE_META[NodeType]][]).map(([k, v]) => (
          <span key={k} className="flex items-center gap-1">
            <span className={cn("inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium",
              v.bg, v.text, v.border)}>
              <v.icon className="h-2.5 w-2.5" />{v.label}
            </span>
          </span>
        ))}
        <span className="text-[11px] text-[#bfbfbf] ml-auto hidden md:inline">
          特征节点 → 选配料件（一对多映射）；配置项 → 子配置项 / 特征节点 / 固定料件
        </span>
      </div>

      {/* 树形表格 */}
      <div className="flex-1 overflow-auto mt-1 border-t border-[#f0f0f0]">
        <table className="w-full border-collapse text-xs min-w-[680px]">
          <thead className="sticky top-0 z-10 bg-[#f5f7fa] border-b border-[#e5e9ef]">
            <tr>
              <th className="w-8 py-2 px-0" />
              <th className="w-[82px] py-2 px-2 text-left text-[11px] font-medium text-[#595959]">节点类型</th>
              <th className="w-[130px] py-2 px-2 text-left text-[11px] font-medium text-[#595959]">物料编码</th>
              <th className="py-2 px-2 text-left text-[11px] font-medium text-[#595959]">名称/描述</th>
              <th className="w-[64px] py-2 px-2 text-right text-[11px] font-medium text-[#595959]">用量</th>
              <th className="w-[44px] py-2 px-2 text-left text-[11px] font-medium text-[#595959]">单位</th>
              <th className="py-2 px-2 text-left text-[11px] font-medium text-[#c41d7f]">物料属性 <span className="text-[10px] font-normal text-[#aaa]">（选配料件）</span></th>
              <th className="w-[170px] py-2 px-2 text-left text-[11px] font-medium text-[#595959]">操作</th>
              <th className="w-8 py-2 px-0" />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-16">
                  <div className="flex flex-col items-center gap-3 text-[#bfbfbf]">
                    <Settings2 className="h-10 w-10 text-[#e5e9ef]" />
                    <p className="text-xs">暂无子项，点击上方按钮开始搭建 BOM 结构</p>
                    <p className="text-[11px]">建议先添加"配置项"，再在配置项下添加"特征节点"和"选配料件"</p>
                  </div>
                </td>
              </tr>
            ) : (
              items.map(item => (
                <TreeRow
                  key={item.id}
                  item={item}
                  nodeType={getNodeType(item)}
                  depth={0}
                  allItems={items}
                  onChange={onChange}
                  onOpenDialog={openDialog}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── 弹窗 ── */}
      {dialog.type === "config" && (
        <AddConfigDialog
          parentLabel={dialog.parentLabel}
          onConfirm={(code, name) => handleAddConfig(dialog.parentId, code, name)}
          onClose={closeDialog}
        />
      )}
      {dialog.type === "feature" && (
        <AddFeatureDialog
          parentLabel={dialog.parentLabel}
          onConfirm={(featureName, options) =>
            handleAddFeature(
              dialog.parentId === "ROOT" ? null : dialog.parentId,
              featureName, options,
            )
          }
          onClose={closeDialog}
        />
      )}
      {(dialog.type === "fixed" || dialog.type === "option") && (
        <AddFixedDialog
          parentLabel={dialog.parentLabel}
          nodeTypeTarget={dialog.type}
          onConfirm={(rows) =>
            dialog.type === "option"
              ? rows.forEach(r => handleAddOption(dialog.parentId as string, r.code.trim(), r.name.trim(), Number(r.qty) || 1, r.unit.trim() || "件"))
              : handleAddFixed(dialog.parentId, rows)
          }
          onClose={closeDialog}
        />
      )}
    </div>
  )
}
