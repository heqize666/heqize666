"use client"

import { useState, useEffect } from "react"
import { Info, Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type {
  SuperBOMRecord, BOMChildItem, ConfigConstraint, AttrConditionItem,
  ConstraintType, ConstraintMatchMode, MaterialAttrType, AttributeConstraint, AttrConstraintEffect,
  ConditionLogic, ConstraintCondition, ConstraintTarget,
} from "@/lib/super-bom-types"
import { BOMMaterialPickerDialog } from "@/components/super-bom/bom-material-picker-dialog"
import { BOMTreeBuilder, getNodeType } from "@/components/super-bom/bom-tree-builder"
import { PRODUCT_CATEGORIES } from "@/lib/super-bom-store"

// 扁平化分类列表（含所有层级）
function flattenCategories(cats: typeof PRODUCT_CATEGORIES): { id: string; name: string; depth: number }[] {
  const result: { id: string; name: string; depth: number }[] = []
  const walk = (list: typeof PRODUCT_CATEGORIES, d: number) => {
    for (const c of list) {
      result.push({ id: c.id, name: c.name, depth: d })
      if (c.children) walk(c.children, d + 1)
    }
  }
  walk(cats, 0)
  return result
}
const FLAT_CATEGORIES = flattenCategories(PRODUCT_CATEGORIES)

type FormMode = "create" | "edit"

interface FormData {
  productName: string
  categoryId: string
  // 物料编码生成规则（三级分类选择）
  codeLevel1: string   // 一级分类 code，如 "PV"
  codeLevel2: string   // 二级分类 code，如 "INV"
  codeLevel3: string   // 三级分类/型号 code，如 "G3"
  parentMaterialCode: string   // 由规则自动生成，只读
  parentMaterialName: string   // 物料名称，可手动修改
  parentMaterialAttr: MaterialAttrType
  specModel: string            // 规格型号
  brand: string                // 品牌
  material: string             // 材质
  department: string
  responsible: string
  remark: string
}

const DEFAULT_FORM: FormData = {
  productName: "",
  categoryId: "",
  codeLevel1: "",
  codeLevel2: "",
  codeLevel3: "",
  parentMaterialCode: "",
  parentMaterialName: "",
  parentMaterialAttr: "配置类",
  specModel: "",
  brand: "",
  material: "",
  department: "研发部门",
  responsible: "",
  remark: "",
}

// ─── 编码生成规则数据 ─────────────────────────────────────────────
const CODE_LEVEL1 = [
  { code: "PV",   label: "光伏" },
  { code: "ESS",  label: "储能" },
  { code: "ELEC", label: "电气" },
  { code: "MECH", label: "机械" },
  { code: "OTH",  label: "其他" },
]

const CODE_LEVEL2: Record<string, { code: string; label: string }[]> = {
  PV:   [{ code: "INV", label: "逆变器" }, { code: "MOD", label: "组件" }, { code: "COMB", label: "汇流箱" }],
  ESS:  [{ code: "BAT", label: "电池包" }, { code: "PCS", label: "储能变流器" }, { code: "BMS", label: "电池管理" }],
  ELEC: [{ code: "CAB", label: "电控柜" }, { code: "PNL", label: "配电盘" }, { code: "CTR", label: "控制器" }],
  MECH: [{ code: "STR", label: "支架" }, { code: "BOX", label: "箱体" }, { code: "CONN", label: "连接件" }],
  OTH:  [{ code: "GEN", label: "通用" }],
}

const CODE_LEVEL3: Record<string, { code: string; label: string }[]> = {
  INV:  [{ code: "G3", label: "三相系列" }, { code: "G1", label: "单相系列" }, { code: "HYB", label: "混合储能系列" }],
  MOD:  [{ code: "M72", label: "72版型" }, { code: "M60", label: "60版型" }],
  COMB: [{ code: "C16", label: "16路" }, { code: "C8", label: "8路" }],
  BAT:  [{ code: "B1", label: "壁挂式" }, { code: "B3", label: "落地式" }],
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

/** 根据三级分类自动生成物料编码和名称 */
function genCodeFromRules(l1: string, l2: string, l3: string): { code: string; name: string } {
  if (!l1) return { code: "", name: "" }
  const parts = [l1, l2, l3].filter(Boolean)
  const code = parts.join("-")
  const l1Label = CODE_LEVEL1.find(x => x.code === l1)?.label ?? l1
  const l2Label = CODE_LEVEL2[l1]?.find(x => x.code === l2)?.label ?? l2
  const l3Label = CODE_LEVEL3[l2]?.find(x => x.code === l3)?.label ?? l3
  const nameParts = [l1Label, l2Label, l3Label].filter(Boolean)
  return { code, name: nameParts.join("-") }
}

function genItemId() {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
}
function genConstraintId() {
  return `c-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
}

interface CreateEditDialogProps {
  open: boolean
  mode: FormMode
  initialData?: SuperBOMRecord
  onClose: () => void
  onSave: (data: Omit<SuperBOMRecord, "id" | "bomCode" | "currentVersion" | "versions" | "approvalRecords" | "createdAt" | "updatedAt" | "syncStatus">) => void
}

export function SuperBOMCreateEditDialog({
  open,
  mode,
  initialData,
  onClose,
  onSave,
}: CreateEditDialogProps) {
  const [form, setForm] = useState<FormData>(DEFAULT_FORM)
  const [bomItems, setBomItems] = useState<BOMChildItem[]>([])
  const [constraints, setConstraints] = useState<ConfigConstraint[]>([])
  const [attributeConstraints, setAttributeConstraints] = useState<AttributeConstraint[]>([])
  const [activeTab, setActiveTab] = useState<"basic" | "bom" | "constraint">("basic")
  // 展开预览面板：key = `${acIdx}-cond-${condIdx}` 或 `${acIdx}-tgt-${tgtIdx}`
  const [expandedPreviews, setExpandedPreviews] = useState<Set<string>>(new Set())
  const togglePreview = (key: string) =>
    setExpandedPreviews(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  // 配置规则子 Tab：基础约束 | 属性约束
  const [constraintSubTab, setConstraintSubTab] = useState<"basic" | "attr">("basic")
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({})
  // BOM子项物料选择弹窗
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerTargetId, setPickerTargetId] = useState<string | null>(null)


  useEffect(() => {
    if (open) {
      if (mode === "edit" && initialData) {
        setForm({
          productName: initialData.productName,
          categoryId: initialData.categoryId || "",
          codeLevel1: initialData.codeLevel1 || "",
          codeLevel2: initialData.codeLevel2 || "",
          codeLevel3: initialData.codeLevel3 || "",
          parentMaterialCode: initialData.parentMaterialCode,
          parentMaterialName: initialData.parentMaterialName,
          parentMaterialAttr: initialData.parentMaterialAttr,
          specModel: initialData.specModel || "",
          brand: initialData.brand || "",
          material: initialData.material || "",
          department: initialData.department,
          responsible: initialData.responsible,
          remark: initialData.remark,
        })
        setBomItems(JSON.parse(JSON.stringify(initialData.bomItems)))
        setConstraints(JSON.parse(JSON.stringify(initialData.constraints)))
        setAttributeConstraints(JSON.parse(JSON.stringify(initialData.attributeConstraints ?? [])))
      } else {
        setForm(DEFAULT_FORM)
        setBomItems([])
        setConstraints([])
        setAttributeConstraints([])
      }
      setErrors({})
      setActiveTab("basic")
      setConstraintSubTab("basic")
      setExpandedPreviews(new Set())
    }
  }, [open, mode, initialData])

  const updateForm = (key: keyof FormData, value: string) => {
    setForm(prev => {
      const next = { ...prev, [key]: value }
      // 联动：分类变化时重新生成编码 & 清空下级选择
      if (key === "codeLevel1") { next.codeLevel2 = ""; next.codeLevel3 = "" }
      if (key === "codeLevel2") { next.codeLevel3 = "" }
      if (["codeLevel1", "codeLevel2", "codeLevel3"].includes(key)) {
        const l1 = key === "codeLevel1" ? value : next.codeLevel1
        const l2 = key === "codeLevel2" ? value : (key === "codeLevel1" ? "" : next.codeLevel2)
        const l3 = key === "codeLevel3" ? value : (key !== "codeLevel3" && key !== "codeLevel1" && key !== "codeLevel2" ? next.codeLevel3 : "")
        const { code, name } = genCodeFromRules(l1, l2, l3)
        next.parentMaterialCode = code
        // 名称仅在未手动修改时自动填充（通过比对旧生成值）
        const oldGenName = genCodeFromRules(prev.codeLevel1, prev.codeLevel2, prev.codeLevel3).name
        if (prev.parentMaterialName === "" || prev.parentMaterialName === oldGenName) {
          next.parentMaterialName = name
        }
      }
      return next
    })
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: undefined }))
  }

  // 打开物料选择弹窗，记录当前要回填的行ID
  const handlePickMaterial = (itemId: string) => {
    setPickerTargetId(itemId)
    setPickerOpen(true)
  }

  const handleAddConstraint = () => {
    setConstraints(prev => [...prev, {
      id: genConstraintId(),
      type: "互斥",
      featureItemId: "",
      featureItemName: "",
      sourceItemId: "",
      sourceItemName: "",
      targetItemId: "",
      targetItemName: "",
      description: "",
      isActive: true,
      priority: prev.length + 1,
    }])
  }
  const updateConstraint = (idx: number, field: keyof ConfigConstraint, value: string | boolean | number) => {
    setConstraints(prev => prev.map((c, i) => i === idx ? { ...c, [field]: value } : c))
  }
  const deleteConstraint = (idx: number) => {
    setConstraints(prev => prev.filter((_, i) => i !== idx))
  }
  const toggleConstraintActive = (idx: number) => {
    setConstraints(prev => prev.map((c, i) => i === idx ? { ...c, isActive: !c.isActive } : c))
  }

  const [bomStructError, setBomStructError] = useState("")

  const validate = (): boolean => {
    const errs: Partial<Record<keyof FormData, string>> = {}
    if (!form.productName.trim()) errs.productName = "模板名称不能为空"

    if (!form.parentMaterialCode.trim()) errs.parentMaterialCode = "顶级节点编码不能为空"
    if (!form.parentMaterialName.trim()) errs.parentMaterialName = "顶级节点名称不能为空"
    if (!form.responsible.trim()) errs.responsible = "负责人不能为空"
    setErrors(errs)
    setBomStructError("")
    return Object.keys(errs).length === 0
  }

  const handleSave = () => {
    if (!validate()) { setActiveTab("basic"); return }
    const catInfo = FLAT_CATEGORIES.find(c => c.id === form.categoryId)
    onSave({
      productName: form.productName,
      categoryId: form.categoryId,
      categoryName: catInfo?.name ?? "",
      codeLevel1: form.codeLevel1,
      codeLevel2: form.codeLevel2,
      codeLevel3: form.codeLevel3,
      parentMaterialCode: form.parentMaterialCode,
      parentMaterialName: form.parentMaterialName,
      parentMaterialAttr: form.parentMaterialAttr,
      specModel: form.specModel,
      brand: form.brand,
      material: form.material,
      department: form.department,
      responsible: form.responsible,
      remark: form.remark,
      status: mode === "edit" && initialData ? initialData.status : "创建中",
      hasOrderBOM: mode === "edit" && initialData ? initialData.hasOrderBOM : false,
      bomItems,
      constraints,
      attributeConstraints,
      createdBy: mode === "edit" && initialData ? initialData.createdBy : "当前用户",
      updatedBy: "当前用户",
    })
    onClose()
  }

  const tabLabels = { basic: "基本信息", bom: "BOM子项", constraint: "配置规则" }

  return (
    <>
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="p-0 overflow-hidden flex flex-col gap-0" style={{ width: "96vw", maxWidth: "96vw", height: "96vh", maxHeight: "96vh" }}>
        <DialogHeader className="px-5 py-4 border-b border-[#e5e9ef]">
          <DialogTitle className="text-[15px]">
            {mode === "create" ? "新增超级BOM" : `编辑超级BOM — ${initialData?.productName}`}
          </DialogTitle>
        </DialogHeader>

        {/* 步骤导航 */}
        <div className="bg-white border-b border-[#e5e9ef] flex">
          {(["basic", "bom", "constraint"] as const).map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 py-3 text-sm transition-colors flex items-center justify-center gap-2",
                activeTab === tab
                  ? "border border-[#4a90d9] text-[#4a90d9] font-medium"
                  : "border border-transparent text-[#999] hover:text-[#555]"
              )}
            >
              <span className={cn(
                "inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px]",
                activeTab === tab ? "bg-[#4a90d9] text-white" : "bg-[#e5e9ef] text-[#999]"
              )}>
                {i + 1}
              </span>
              {tabLabels[tab]}
              {tab === "basic" && Object.keys(errors).length > 0 && (
                <span className="text-red-500">*</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* 基本信息 */}
          {activeTab === "basic" && (
            <div className="p-5 grid grid-cols-2 gap-x-8 gap-y-4">
              {/* 步骤引导提示 */}
              <div className="col-span-2 bg-[#e6f4ff] border border-[#91caff] rounded px-3 py-2 text-xs text-[#0958d9] flex items-start gap-2">
                <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                先选择产品分类并维护顶级节点物料信息，再在"BOM子项"中搭建配置项/特征项结构，最后在"配置规则"中设置约束关系后方可发布。
              </div>

              <div>
                <label className="block text-xs text-[#555] mb-1">模板名称 <span className="text-red-500">*</span></label>
                <Input
                  value={form.productName}
                  onChange={e => updateForm("productName", e.target.value)}
                  placeholder="如：光伏逆变器-定制系列"
                  className={cn("h-8 text-xs border-[#dce0e8]", errors.productName && "border-red-400")}
                />
                {errors.productName && <p className="text-[11px] text-red-500 mt-0.5">{errors.productName}</p>}
              </div>



              {/* 物料编码生成���则 — 三级分��选择，占满两列 */}
              <div className="col-span-2">
                <label className="block text-xs text-[#555] mb-1.5">
                  顶级节点物料编�� <span className="text-red-500">*</span>
                  <span className="ml-2 text-[#aaa] font-normal">（通过分类规则自动生成编码）</span>
                </label>
                <div className="bg-[#f8fafc] border border-[#e5e9ef] rounded-lg px-4 py-3 space-y-3">
                  {/* 三级联动选择 */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <span className="block text-[11px] text-[#888] mb-1">一级分类</span>
                      <Select value={form.codeLevel1 || "__none__"} onValueChange={v => updateForm("codeLevel1", v === "__none__" ? "" : v)}>
                        <SelectTrigger className="h-8 text-xs border-[#dce0e8] bg-white">
                          <SelectValue placeholder="请选择" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__" className="text-xs text-[#bbb]">— 请选择 —</SelectItem>
                          {CODE_LEVEL1.map(x => (
                            <SelectItem key={x.code} value={x.code} className="text-xs">
                              <span className="font-mono text-[#1677ff] mr-1.5">{x.code}</span>{x.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#888] mb-1">二级分类</span>
                      <Select
                        value={form.codeLevel2 || "__none__"}
                        onValueChange={v => updateForm("codeLevel2", v === "__none__" ? "" : v)}
                        disabled={!form.codeLevel1}
                      >
                        <SelectTrigger className="h-8 text-xs border-[#dce0e8] bg-white disabled:bg-[#f5f5f5]">
                          <SelectValue placeholder={form.codeLevel1 ? "请选择" : "先选一级"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__" className="text-xs text-[#bbb]">— 请选择 —</SelectItem>
                          {(CODE_LEVEL2[form.codeLevel1] ?? []).map(x => (
                            <SelectItem key={x.code} value={x.code} className="text-xs">
                              <span className="font-mono text-[#1677ff] mr-1.5">{x.code}</span>{x.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#888] mb-1">三级分类 / 型号系列</span>
                      <Select
                        value={form.codeLevel3 || "__none__"}
                        onValueChange={v => updateForm("codeLevel3", v === "__none__" ? "" : v)}
                        disabled={!form.codeLevel2}
                      >
                        <SelectTrigger className="h-8 text-xs border-[#dce0e8] bg-white disabled:bg-[#f5f5f5]">
                          <SelectValue placeholder={form.codeLevel2 ? "请选择" : "先选二级"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__" className="text-xs text-[#bbb]">— 请选择 —</SelectItem>
                          {(CODE_LEVEL3[form.codeLevel2] ?? []).map(x => (
                            <SelectItem key={x.code} value={x.code} className="text-xs">
                              <span className="font-mono text-[#1677ff] mr-1.5">{x.code}</span>{x.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* 生成编码预览 */}
                  <div className="flex items-center gap-3 pt-0.5">
                    <div className="flex-1">
                      <span className="block text-[11px] text-[#888] mb-1">生成物料编码（自动）</span>
                      <div className={cn(
                        "h-8 px-3 flex items-center rounded border text-xs font-mono",
                        form.parentMaterialCode
                          ? "border-[#4a90d9] bg-[#e6f4ff] text-[#1677ff] font-semibold"
                          : "border-[#e5e9ef] bg-[#f5f5f5] text-[#bbb]",
                        errors.parentMaterialCode && "border-red-400 bg-[#fff1f0]"
                      )}>
                        {form.parentMaterialCode || "选择分类后自动生成"}
                      </div>
                      {errors.parentMaterialCode && <p className="text-[11px] text-red-500 mt-0.5">{errors.parentMaterialCode}</p>}
                    </div>
                    <div className="flex-1">
                      <span className="block text-[11px] text-[#888] mb-1">
                        顶级节点物料名称 <span className="text-red-500">*</span>
                        <span className="ml-1 text-[#aaa]">（可手动修改）</span>
                      </span>
                      <Input
                        value={form.parentMaterialName}
                        onChange={e => updateForm("parentMaterialName", e.target.value)}
                        placeholder="自动填入，可修改"
                        className={cn("h-8 text-xs border-[#dce0e8]", errors.parentMaterialName && "border-red-400")}
                      />
                      {errors.parentMaterialName && <p className="text-[11px] text-red-500 mt-0.5">{errors.parentMaterialName}</p>}
                    </div>
                  </div>

                  {/* 规格型号 / 品牌 / 材质 */}
                  <div className="grid grid-cols-3 gap-3 pt-0.5">
                    <div>
                      <span className="block text-[11px] text-[#888] mb-1">规格型号</span>
                      <Input
                        value={form.specModel}
                        onChange={e => updateForm("specModel", e.target.value)}
                        placeholder="请输入规格型号"
                        className="h-8 text-xs border-[#dce0e8]"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#888] mb-1">品牌</span>
                      <Input
                        value={form.brand}
                        onChange={e => updateForm("brand", e.target.value)}
                        placeholder="请输入品牌"
                        className="h-8 text-xs border-[#dce0e8]"
                      />
                    </div>
                    <div>
                      <span className="block text-[11px] text-[#888] mb-1">材质</span>
                      <Input
                        value={form.material}
                        onChange={e => updateForm("material", e.target.value)}
                        placeholder="请输入材质"
                        className="h-8 text-xs border-[#dce0e8]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#555] mb-1">所属部门</label>
                <Select value={form.department} onValueChange={v => updateForm("department", v)}>
                  <SelectTrigger className="h-8 text-xs border-[#dce0e8]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["研发部门", "电气部门", "机械部门", "生产部门", "质量部门", "采购部门"].map(d => (
                      <SelectItem key={d} value={d} className="text-xs">{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-[#555] mb-1">负责人 <span className="text-red-500">*</span></label>
                <Input
                  value={form.responsible}
                  onChange={e => updateForm("responsible", e.target.value)}
                  placeholder="负责人姓名"
                  className={cn("h-8 text-xs border-[#dce0e8]", errors.responsible && "border-red-400")}
                />
                {errors.responsible && <p className="text-[11px] text-red-500 mt-0.5">{errors.responsible}</p>}
              </div>

              <div className="col-span-2">
                <label className="block text-xs text-[#555] mb-1">�����说明</label>
                <textarea
                  value={form.remark}
                  onChange={e => updateForm("remark", e.target.value)}
                  placeholder="描述该超级BOM的用途、选配说明等..."
                  rows={3}
                  className="w-full text-xs border border-[#dce0e8] rounded px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-[#4a90d9] text-[#333] placeholder:text-[#bbb]"
                />
              </div>
            </div>
          )}

          {/* BOM子项 */}
          {activeTab === "bom" && (
            <>

              <BOMTreeBuilder
                items={bomItems}
                topMaterialCode={form.parentMaterialCode}
                topMaterialName={form.parentMaterialName}
                onChange={setBomItems}
                onPickMaterial={handlePickMaterial}
              />
            </>
          )}

          {/* 配置规则 */}
          {activeTab === "constraint" && (() => {
            // 递归提取所有特征类节点
            function collectFeatureNodes(list: BOMChildItem[]): BOMChildItem[] {
              const result: BOMChildItem[] = []
              for (const it of list) {
                if (getNodeType(it) === "feature") result.push(it)
                if (it.subItems) result.push(...collectFeatureNodes(it.subItems))
              }
              return result
            }
            const featureNodes = collectFeatureNodes(bomItems)

            // 获取某特征类的所有子项（选配物料）
            const getSubItems = (featureId: string) =>
              featureNodes.find(f => f.id === featureId)?.subItems ?? []

            // 获取某特征类子项中所有已定义的属性 key 集合
            const getAttrKeys = (featureId: string): string[] => {
              const keys = new Set<string>()
              getSubItems(featureId).forEach(s => (s.attributes ?? []).forEach(a => keys.add(a.key)))
              return Array.from(keys)
            }

            // 获取某特征类子项在某属性 key 下所有已出现的值
            const getAttrValues = (featureId: string, attrKey: string): string[] => {
              const vals = new Set<string>()
              getSubItems(featureId).forEach(s =>
                (s.attributes ?? []).filter(a => a.key === attrKey).forEach(a => vals.add(a.value))
              )
              return Array.from(vals)
            }

            const genAttrId = () => `ac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
            const genCondId = () => `cond-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
            const genTgtId  = () => `tgt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

            const makeBlankCondition = (): ConstraintCondition => ({
              id: genCondId(), featureId: "", featureCode: "", attrKey: "", attrValue: "",
            })
            const makeBlankTarget = (): ConstraintTarget => ({
              id: genTgtId(), featureId: "", featureCode: "", attrKey: "", attrValue: "",
            })

            const addAttrConstraint = () => {
              setAttributeConstraints(prev => [...prev, {
                id: genAttrId(),
                name: "",
                isActive: true,
                conditions: [makeBlankCondition()],
                conditionLogic: "AND" as ConditionLogic,
                effect: "仅允许" as AttrConstraintEffect,
                targets: [makeBlankTarget()],
                description: "",
              }])
            }

            const updateAC = (idx: number, patch: Partial<AttributeConstraint>) => {
              setAttributeConstraints(prev => prev.map((c, i) => i === idx ? { ...c, ...patch } : c))
            }
            const deleteAC = (idx: number) => {
              setAttributeConstraints(prev => prev.filter((_, i) => i !== idx))
            }

            // 条件行操作
            const addCondition = (acIdx: number) => {
              setAttributeConstraints(prev => prev.map((c, i) =>
                i === acIdx ? { ...c, conditions: [...c.conditions, makeBlankCondition()] } : c
              ))
            }
            const updateCondition = (acIdx: number, condIdx: number, patch: Partial<ConstraintCondition>) => {
              setAttributeConstraints(prev => prev.map((c, i) =>
                i === acIdx
                  ? { ...c, conditions: c.conditions.map((cd, ci) => ci === condIdx ? { ...cd, ...patch } : cd) }
                  : c
              ))
            }
            const deleteCondition = (acIdx: number, condIdx: number) => {
              setAttributeConstraints(prev => prev.map((c, i) =>
                i === acIdx ? { ...c, conditions: c.conditions.filter((_, ci) => ci !== condIdx) } : c
              ))
            }

            // 目标行操作
            const addTarget = (acIdx: number) => {
              setAttributeConstraints(prev => prev.map((c, i) =>
                i === acIdx ? { ...c, targets: [...c.targets, makeBlankTarget()] } : c
              ))
            }
            const updateTarget = (acIdx: number, tgtIdx: number, patch: Partial<ConstraintTarget>) => {
              setAttributeConstraints(prev => prev.map((c, i) =>
                i === acIdx
                  ? { ...c, targets: c.targets.map((t, ti) => ti === tgtIdx ? { ...t, ...patch } : t) }
                  : c
              ))
            }
            const deleteTarget = (acIdx: number, tgtIdx: number) => {
              setAttributeConstraints(prev => prev.map((c, i) =>
                i === acIdx ? { ...c, targets: c.targets.filter((_, ti) => ti !== tgtIdx) } : c
              ))
            }

            const noFeatures = featureNodes.length === 0

            return (
              <div className="flex flex-col h-full">
                {/* 子 Tab 导航 */}
                <div className="px-4 pt-2 border-b border-[#f0f0f0] bg-white shrink-0">
                  <div className="flex items-end gap-0">
                    {([
                      { key: "basic", label: "基础约束", count: constraints.length, desc: "互斥 / 依赖 / 必���" },
                      { key: "attr",  label: "属性约束", count: attributeConstraints.length, desc: "与条件(AND) / 或条件(OR)" },
                    ] as const).map(tab => (
                      <button
                        key={tab.key}
                        onClick={() => setConstraintSubTab(tab.key)}
                        className={cn(
                          "flex items-center gap-1.5 px-4 py-2 text-xs border-b-2 transition-colors",
                          constraintSubTab === tab.key
                            ? "border-[#1677ff] text-[#1677ff] font-medium"
                            : "border-transparent text-[#8c8c8c] hover:text-[#555]"
                        )}
                      >
                        {tab.label}
                        {tab.count > 0 && (
                          <span className={cn(
                            "text-[10px] px-1.5 py-0.5 rounded-full",
                            constraintSubTab === tab.key
                              ? "bg-[#e6f4ff] text-[#1677ff]"
                              : "bg-[#f5f5f5] text-[#8c8c8c]"
                          )}>{tab.count}</span>
                        )}
                        <span className="text-[10px] text-[#bbb] hidden sm:inline">({tab.desc})</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 无特征类提示 */}
                {noFeatures && (
                  <div className="mx-4 mt-3 px-3 py-2 bg-amber-50 border border-amber-200 rounded text-xs text-amber-700 flex items-center gap-1.5 shrink-0">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    请先在「BOM子项」中添加特征类物料及其选配子项，配置物料属性后，约束规则才能生效。
                  </div>
                )}

                {/* ── 基础约束 子Tab ── */}
                {constraintSubTab === "basic" && (
                  <div className="flex-1 overflow-auto px-4 py-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-[11px] text-[#8c8c8c]">
                        <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-[#faad14]" />互斥：选A则不可选B</span>
                        <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-[#1677ff]" />依赖：选A则必须选B</span>
                        <span className="flex items-center gap-1"><span className="inline-block w-2 h-2 rounded-full bg-[#ff4d4f]" />必选：特征类不可为空</span>
                      </div>
                      <Button size="sm" variant="outline" className="h-7 px-3 text-xs border-[#dce0e8]"
                        onClick={() => setConstraints(prev => [...prev, {
                          id: `cc-${Date.now()}`, type: "互斥",
                          featureItemId: "", featureItemName: "",
                          sourceMatchMode: "material", sourceItemId: "", sourceItemName: "",
                          sourceAttrConditions: [],
                          targetFeatureItemId: "", targetFeatureItemName: "",
                          targetMatchMode: "material", targetItemId: "", targetItemName: "",
                          targetAttrConditions: [],
                          description: "", isActive: true, priority: prev.length + 1,
                        }])}
                        disabled={noFeatures}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" />添加约束
                      </Button>
                    </div>
                    {constraints.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-14 text-[#bbb]">
                        <div className="text-sm mb-1">暂无基础约束规则</div>
                        <div className="text-xs">点击「添加约束」设置互斥、依赖或必选关系</div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {constraints.map((cc, ccIdx) => {
                          type TCKey = ConstraintType
                          const typeColors: Record<TCKey, { dot: string; bg: string; border: string; text: string }> = {
                            "互斥":   { dot: "bg-[#faad14]", bg: "bg-[#fffbe6]", border: "border-[#ffe58f]",  text: "text-[#d48806]" },
                            "依赖":   { dot: "bg-[#1677ff]", bg: "bg-[#e6f4ff]", border: "border-[#91caff]",  text: "text-[#1677ff]" },
                            "必选":   { dot: "bg-[#ff4d4f]", bg: "bg-[#fff1f0]", border: "border-[#ffccc7]",  text: "text-[#cf1322]" },
                            "与条件": { dot: "bg-[#722ed1]", bg: "bg-[#f9f0ff]", border: "border-[#d3adf7]",  text: "text-[#722ed1]" },
                            "或条件": { dot: "bg-[#13c2c2]", bg: "bg-[#e6fffb]", border: "border-[#87e8de]",  text: "text-[#08979c]" },
                          }
                          const tc = typeColors[cc.type] ?? typeColors["互斥"]
                          const ccFeatureNode = featureNodes.find(f => f.id === cc.featureItemId)
                          const ccSubItems = ccFeatureNode?.subItems ?? []
                          return (
                            <div key={cc.id} className={cn("border rounded-xl overflow-hidden transition-opacity", !cc.isActive && "opacity-50", tc.border)}>
                              {/* 头部 */}
                              <div className={cn("flex items-center gap-2 px-3 py-2 border-b", tc.bg, tc.border)}>
                                <span className={cn("w-2 h-2 rounded-full shrink-0", tc.dot)} />
                                <Select value={cc.type} onValueChange={v => setConstraints(prev => prev.map((c, i) =>
                                  i === ccIdx ? { ...c, type: v as ConstraintType, sourceItemId: "", targetItemId: "" } : c
                                ))}>
                                  <SelectTrigger className={cn("h-6 text-[11px] font-semibold w-24 border-0 bg-transparent px-1 focus:ring-0 shadow-none", tc.text)}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {(["互斥", "依赖", "必选"] as ConstraintType[]).map(t => (
                                      <SelectItem key={t} value={t} className="text-xs">{t}约束</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <span className="text-[11px] text-[#8c8c8c]">—</span>
                                <Input value={cc.description}
                                  onChange={e => setConstraints(prev => prev.map((c, i) => i === ccIdx ? { ...c, description: e.target.value } : c))}
                                  placeholder="规则说明（选填）"
                                  className="flex-1 h-6 text-[11px] border-0 bg-transparent px-1 focus-visible:ring-0 placeholder:text-[#bbb]"
                                />
                                <button onClick={() => setConstraints(prev => prev.map((c, i) => i === ccIdx ? { ...c, isActive: !c.isActive } : c))}
                                  className={cn("w-7 h-3.5 rounded-full relative transition-colors shrink-0", cc.isActive ? "bg-[#52c41a]" : "bg-[#dce0e8]")}>
                                  <span className={cn("absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full shadow transition-transform", cc.isActive ? "translate-x-3.5" : "translate-x-0.5")} />
                                </button>
                                <button onClick={() => setConstraints(prev => prev.filter((_, i) => i !== ccIdx))}
                                  className="text-[#ccc] hover:text-red-500 transition-colors shrink-0">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              {/* 规则体 */}
                              <div className="bg-white px-4 py-3">
                                {cc.type === "必选" ? (
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] text-[#8c8c8c] shrink-0">特征类</span>
                                    <Select value={cc.featureItemId || "__none__"}
                                      onValueChange={v => setConstraints(prev => prev.map((c, i) => i === ccIdx
                                        ? { ...c, featureItemId: v === "__none__" ? "" : v, featureItemName: featureNodes.find(f => f.id === v)?.materialName ?? "" }
                                        : c))}>
                                      <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-48">
                                        <SelectValue placeholder="选择特征类" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="__none__" className="text-xs text-[#bbb]">— 选择特征类 —</SelectItem>
                                        {featureNodes.map(f => (
                                          <SelectItem key={f.id} value={f.id} className="text-xs">
                                            <span className="font-mono text-[#1677ff] mr-1">{f.materialCode}</span>{f.materialName}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <span className="text-[11px] text-[#cf1322] font-medium ml-2">在选配时必须选择，不可为空</span>
                                  </div>
                                ) : (() => {
                                  // 目标特征类（可独立于源特征类）
                                  const tgtFeatureId = cc.targetFeatureItemId || cc.featureItemId
                                  const tgtFeatureNode = featureNodes.find(f => f.id === tgtFeatureId)
                                  const tgtSubItems = tgtFeatureNode?.subItems ?? []

                                  // 源特征类所有属性键
                                  const srcAttrKeys = Array.from(new Set(
                                    ccSubItems.flatMap(s => (s.attributes ?? []).map(a => a.key))
                                  ))

                                  // 工具函数：按多属性条件（AND/OR）匹配物料
                                  const matchByAttrConditions = (items: BOMChildItem[], conds: typeof cc.sourceAttrConditions) => {
                                    if (!conds || conds.length === 0) return []
                                    return items.filter(s => {
                                      const attrs = s.attributes ?? []
                                      // 依次计算，初始值为第一条
                                      let result = attrs.some(a => a.key === conds[0].key && a.value === conds[0].value)
                                      for (let ci = 1; ci < conds.length; ci++) {
                                        const hit = attrs.some(a => a.key === conds[ci].key && a.value === conds[ci].value)
                                        result = conds[ci].logic === "AND" ? result && hit : result || hit
                                      }
                                      return result
                                    })
                                  }

                                  // 源匹配件数
                                  const srcMatchCount = cc.sourceMatchMode === "attribute"
                                    ? matchByAttrConditions(ccSubItems, cc.sourceAttrConditions ?? []).length
                                    : 0

                                  // 目标特征类所有属性键
                                  const tgtAttrKeys = Array.from(new Set(
                                    tgtSubItems.flatMap(s => (s.attributes ?? []).map(a => a.key))
                                  ))

                                  // 目标匹配件数
                                  const tgtMatchCount = cc.targetMatchMode === "attribute"
                                    ? matchByAttrConditions(tgtSubItems, cc.targetAttrConditions ?? []).length
                                    : 0

                                  // 模式切换按钮组件
                                  const ModeToggle = ({ mode, onChange }: { mode: ConstraintMatchMode, onChange: (m: ConstraintMatchMode) => void }) => (
                                    <div className="flex items-center rounded border border-[#dce8ff] overflow-hidden shrink-0">
                                      {(["material", "attribute"] as ConstraintMatchMode[]).map(m => (
                                        <button key={m} onClick={() => onChange(m)}
                                          className={cn("px-2 py-0.5 text-[10px] transition-colors",
                                            mode === m ? "bg-[#1677ff] text-white" : "bg-white text-[#8c8c8c] hover:bg-[#f0f6ff]")}>
                                          {m === "material" ? "指定物料" : "按属性"}
                                        </button>
                                      ))}
                                    </div>
                                  )

                                  return (
                                    <div className="space-y-2.5">
                                      {/* 行1：源特征类 */}
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-[11px] text-[#8c8c8c] w-16 shrink-0">条件特征类</span>
                                        <Select value={cc.featureItemId || "__none__"}
                                          onValueChange={v => setConstraints(prev => prev.map((c, i) => i === ccIdx
                                            ? { ...c, featureItemId: v === "__none__" ? "" : v,
                                                featureItemName: featureNodes.find(f => f.id === v)?.materialName ?? "",
                                                sourceItemId: "", sourceAttrConditions: [] }
                                            : c))}>
                                          <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-44">
                                            <SelectValue placeholder="选择特征类" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="__none__" className="text-xs text-[#bbb]">— 选择特征类 —</SelectItem>
                                            {featureNodes.map(f => (
                                              <SelectItem key={f.id} value={f.id} className="text-xs">
                                                <span className="font-mono text-[#1677ff] mr-1">{f.materialCode}</span>{f.materialName}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                        <span className="text-[11px] text-[#8c8c8c] shrink-0">中</span>
                                        {/* 源端模式切换 */}
                                        <ModeToggle mode={cc.sourceMatchMode || "material"}
                                          onChange={m => setConstraints(prev => prev.map((c, i) => i === ccIdx
                                            ? { ...c, sourceMatchMode: m, sourceItemId: "", sourceAttrConditions: [] } : c))} />
                                        {/* 源端：指定物料 */}
                                        {(cc.sourceMatchMode || "material") === "material" ? (
                                          <Select value={cc.sourceItemId || "__none__"}
                                            onValueChange={v => setConstraints(prev => prev.map((c, i) => i === ccIdx
                                              ? { ...c, sourceItemId: v === "__none__" ? "" : v, sourceItemName: ccSubItems.find(s => s.id === v)?.materialName ?? "" }
                                              : c))}
                                            disabled={!cc.featureItemId}>
                                            <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-40">
                                              <SelectValue placeholder="选择物料" />
                                            </SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="__none__" className="text-xs text-[#bbb]">— 选择物料 —</SelectItem>
                                              {ccSubItems.map(s => (
                                                <SelectItem key={s.id} value={s.id} className="text-xs">
                                                  <span className="font-mono text-[#1677ff] mr-1 text-[10px]">{s.materialCode}</span>{s.materialName}
                                                </SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        ) : (
                                          /* 源端：多属性条件列表 */
                                          <div className="flex flex-col gap-1 flex-1 min-w-0">
                                            {(cc.sourceAttrConditions ?? []).map((cond, condIdx) => {
                                              const condAttrVals = cond.key
                                                ? Array.from(new Set(ccSubItems.flatMap(s =>
                                                    (s.attributes ?? []).filter(a => a.key === cond.key).map(a => a.value))))
                                                : []
                                              return (
                                                <div key={cond.id} className="flex items-center gap-1.5">
                                                  {condIdx > 0 ? (
                                                    <button
                                                      onClick={() => setConstraints(prev => prev.map((c, i) => {
                                                        if (i !== ccIdx) return c
                                                        const conds = [...(c.sourceAttrConditions ?? [])]
                                                        conds[condIdx] = { ...conds[condIdx], logic: conds[condIdx].logic === "AND" ? "OR" : "AND" }
                                                        return { ...c, sourceAttrConditions: conds }
                                                      }))}
                                                      className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded border transition-colors shrink-0 w-9 text-center",
                                                        cond.logic === "AND"
                                                          ? "bg-[#e6f4ff] text-[#1677ff] border-[#91caff] hover:bg-[#bae0ff]"
                                                          : "bg-[#fff7e6] text-[#d46b08] border-[#ffd591] hover:bg-[#ffd591]/60"
                                                      )}>{cond.logic}</button>
                                                  ) : (
                                                    <span className="w-9 shrink-0" />
                                                  )}
                                                  <Select value={cond.key || "__none__"}
                                                    onValueChange={v => setConstraints(prev => prev.map((c, i) => {
                                                      if (i !== ccIdx) return c
                                                      const conds = [...(c.sourceAttrConditions ?? [])]
                                                      conds[condIdx] = { ...conds[condIdx], key: v === "__none__" ? "" : v, value: "" }
                                                      return { ...c, sourceAttrConditions: conds }
                                                    }))} disabled={!cc.featureItemId}>
                                                    <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-24">
                                                      <SelectValue placeholder="属性名" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                      <SelectItem value="__none__" className="text-xs text-[#bbb]">属性名</SelectItem>
                                                      {srcAttrKeys.map(k => <SelectItem key={k} value={k} className="text-xs">{k}</SelectItem>)}
                                                    </SelectContent>
                                                  </Select>
                                                  <span className="text-[10px] text-[#8c8c8c]">=</span>
                                                  <Select value={cond.value || "__none__"}
                                                    onValueChange={v => setConstraints(prev => prev.map((c, i) => {
                                                      if (i !== ccIdx) return c
                                                      const conds = [...(c.sourceAttrConditions ?? [])]
                                                      conds[condIdx] = { ...conds[condIdx], value: v === "__none__" ? "" : v }
                                                      return { ...c, sourceAttrConditions: conds }
                                                    }))} disabled={!cond.key}>
                                                    <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-24">
                                                      <SelectValue placeholder="属性值" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                      <SelectItem value="__none__" className="text-xs text-[#bbb]">属性值</SelectItem>
                                                      {condAttrVals.map(v => <SelectItem key={v} value={v} className="text-xs">{v}</SelectItem>)}
                                                    </SelectContent>
                                                  </Select>
                                                  <button onClick={() => setConstraints(prev => prev.map((c, i) => i !== ccIdx ? c : {
                                                    ...c, sourceAttrConditions: (c.sourceAttrConditions ?? []).filter((_, j) => j !== condIdx)
                                                  }))} className="text-[#ccc] hover:text-[#ff4d4f] transition-colors shrink-0">
                                                    <Trash2 className="h-3 w-3" />
                                                  </button>
                                                </div>
                                              )
                                            })}
                                            <div className="flex items-center gap-2 mt-0.5">
                                              <span className="w-9 shrink-0" />
                                              <button
                                                onClick={() => setConstraints(prev => prev.map((c, i) => i !== ccIdx ? c : {
                                                  ...c, sourceAttrConditions: [...(c.sourceAttrConditions ?? []),
                                                    { id: `sc-${Date.now()}`, key: "", value: "", logic: "AND" }]
                                                }))} disabled={!cc.featureItemId}
                                                className="flex items-center gap-0.5 text-[10px] text-[#1677ff] hover:text-[#4096ff] disabled:text-[#bbb] transition-colors">
                                                <Plus className="h-3 w-3" />添加属性条件
                                              </button>
                                              {srcMatchCount > 0 && (
                                                <span className="text-[10px] text-[#4a90d9] bg-[#e6f4ff] px-1.5 py-0.5 rounded">匹配 {srcMatchCount} 件</span>
                                              )}
                                              {(cc.sourceAttrConditions ?? []).length === 0 && cc.featureItemId && (
                                                <span className="text-[10px] text-[#bbb]">请添加属性条件</span>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>

                                      {/* 连接符 */}
                                      <div className="flex items-center gap-2 ml-16">
                                        <span className={cn("text-[11px] font-semibold px-3 py-1 rounded-full shrink-0",
                                          cc.type === "互斥"
                                            ? "text-[#d48806] bg-[#fff7e6] border border-[#ffe58f]"
                                            : "text-[#1677ff] bg-[#e6f4ff] border border-[#91caff]")}>
                                          {cc.type === "互斥" ? "则不可选" : "则必须选"}
                                        </span>
                                      </div>

                                      {/* 行2：目标特征类（可跨特征类） */}
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-[11px] text-[#8c8c8c] w-16 shrink-0">目标特征类</span>
                                        <Select
                                          value={cc.targetFeatureItemId || cc.featureItemId || "__none__"}
                                          onValueChange={v => setConstraints(prev => prev.map((c, i) => i === ccIdx
                                            ? { ...c, targetFeatureItemId: v === "__none__" ? "" : v,
                                                targetFeatureItemName: featureNodes.find(f => f.id === v)?.materialName ?? "",
                                                targetItemId: "", targetAttrConditions: [] }
                                            : c))}>
                                          <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-44">
                                            <SelectValue placeholder="选择目标特征类" />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="__none__" className="text-xs text-[#bbb]">— 同源特征类 —</SelectItem>
                                            {featureNodes.map(f => (
                                              <SelectItem key={f.id} value={f.id} className="text-xs">
                                                <span className="font-mono text-[#1677ff] mr-1">{f.materialCode}</span>{f.materialName}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                        <span className="text-[11px] text-[#8c8c8c] shrink-0">中</span>
                                        {/* 目标端模式切换 */}
                                        <ModeToggle mode={cc.targetMatchMode || "material"}
                                          onChange={m => setConstraints(prev => prev.map((c, i) => i === ccIdx
                                            ? { ...c, targetMatchMode: m, targetItemId: "", targetAttrConditions: [] } : c))} />
                                        {/* 目标端：指定物料 */}
                                        {(cc.targetMatchMode || "material") === "material" ? (
                                          <Select value={cc.targetItemId || "__none__"}
                                            onValueChange={v => setConstraints(prev => prev.map((c, i) => i === ccIdx
                                              ? { ...c, targetItemId: v === "__none__" ? "" : v, targetItemName: tgtSubItems.find(s => s.id === v)?.materialName ?? "" }
                                              : c))}
                                            disabled={!cc.featureItemId}>
                                            <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-40">
                                              <SelectValue placeholder="选择物料" />
                                            </SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="__none__" className="text-xs text-[#bbb]">— 选择物料 —</SelectItem>
                                              {tgtSubItems.filter(s => s.id !== cc.sourceItemId).map(s => (
                                                <SelectItem key={s.id} value={s.id} className="text-xs">
                                                  <span className="font-mono text-[#1677ff] mr-1 text-[10px]">{s.materialCode}</span>{s.materialName}
                                                </SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        ) : (
                                          /* 目标端：多属性条件列表 */
                                          <div className="flex flex-col gap-1 flex-1 min-w-0">
                                            {(cc.targetAttrConditions ?? []).map((cond, condIdx) => {
                                              const condAttrVals = cond.key
                                                ? Array.from(new Set(tgtSubItems.flatMap(s =>
                                                    (s.attributes ?? []).filter(a => a.key === cond.key).map(a => a.value))))
                                                : []
                                              return (
                                                <div key={cond.id} className="flex items-center gap-1.5">
                                                  {condIdx > 0 ? (
                                                    <button
                                                      onClick={() => setConstraints(prev => prev.map((c, i) => {
                                                        if (i !== ccIdx) return c
                                                        const conds = [...(c.targetAttrConditions ?? [])]
                                                        conds[condIdx] = { ...conds[condIdx], logic: conds[condIdx].logic === "AND" ? "OR" : "AND" }
                                                        return { ...c, targetAttrConditions: conds }
                                                      }))}
                                                      className={cn("text-[10px] font-bold px-1.5 py-0.5 rounded border transition-colors shrink-0 w-9 text-center",
                                                        cond.logic === "AND"
                                                          ? "bg-[#e6f4ff] text-[#1677ff] border-[#91caff] hover:bg-[#bae0ff]"
                                                          : "bg-[#fff7e6] text-[#d46b08] border-[#ffd591] hover:bg-[#ffd591]/60"
                                                      )}>{cond.logic}</button>
                                                  ) : (
                                                    <span className="w-9 shrink-0" />
                                                  )}
                                                  <Select value={cond.key || "__none__"}
                                                    onValueChange={v => setConstraints(prev => prev.map((c, i) => {
                                                      if (i !== ccIdx) return c
                                                      const conds = [...(c.targetAttrConditions ?? [])]
                                                      conds[condIdx] = { ...conds[condIdx], key: v === "__none__" ? "" : v, value: "" }
                                                      return { ...c, targetAttrConditions: conds }
                                                    }))} disabled={!cc.featureItemId}>
                                                    <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-24">
                                                      <SelectValue placeholder="属性名" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                      <SelectItem value="__none__" className="text-xs text-[#bbb]">属性名</SelectItem>
                                                      {tgtAttrKeys.map(k => <SelectItem key={k} value={k} className="text-xs">{k}</SelectItem>)}
                                                    </SelectContent>
                                                  </Select>
                                                  <span className="text-[10px] text-[#8c8c8c]">=</span>
                                                  <Select value={cond.value || "__none__"}
                                                    onValueChange={v => setConstraints(prev => prev.map((c, i) => {
                                                      if (i !== ccIdx) return c
                                                      const conds = [...(c.targetAttrConditions ?? [])]
                                                      conds[condIdx] = { ...conds[condIdx], value: v === "__none__" ? "" : v }
                                                      return { ...c, targetAttrConditions: conds }
                                                    }))} disabled={!cond.key}>
                                                    <SelectTrigger className="h-7 text-xs border-[#dce8ff] bg-[#f8faff] w-24">
                                                      <SelectValue placeholder="属性值" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                      <SelectItem value="__none__" className="text-xs text-[#bbb]">属性值</SelectItem>
                                                      {condAttrVals.map(v => <SelectItem key={v} value={v} className="text-xs">{v}</SelectItem>)}
                                                    </SelectContent>
                                                  </Select>
                                                  <button onClick={() => setConstraints(prev => prev.map((c, i) => i !== ccIdx ? c : {
                                                    ...c, targetAttrConditions: (c.targetAttrConditions ?? []).filter((_, j) => j !== condIdx)
                                                  }))} className="text-[#ccc] hover:text-[#ff4d4f] transition-colors shrink-0">
                                                    <Trash2 className="h-3 w-3" />
                                                  </button>
                                                </div>
                                              )
                                            })}
                                            <div className="flex items-center gap-2 mt-0.5">
                                              <span className="w-9 shrink-0" />
                                              <button
                                                onClick={() => setConstraints(prev => prev.map((c, i) => i !== ccIdx ? c : {
                                                  ...c, targetAttrConditions: [...(c.targetAttrConditions ?? []),
                                                    { id: `tc-${Date.now()}`, key: "", value: "", logic: "AND" }]
                                                }))} disabled={!cc.featureItemId}
                                                className="flex items-center gap-0.5 text-[10px] text-[#1677ff] hover:text-[#4096ff] disabled:text-[#bbb] transition-colors">
                                                <Plus className="h-3 w-3" />添加属性条件
                                              </button>
                                              {tgtMatchCount > 0 && (
                                                <span className={cn("text-[10px] px-1.5 py-0.5 rounded",
                                                  cc.type === "互斥" ? "text-[#d48806] bg-[#fff7e6]" : "text-[#389e0d] bg-[#d9f7be]")}>
                                                  {cc.type === "互斥" ? "禁止" : "允许"} {tgtMatchCount} 件
                                                </span>
                                              )}
                                              {(cc.targetAttrConditions ?? []).length === 0 && cc.featureItemId && (
                                                <span className="text-[10px] text-[#bbb]">请添加属性条件</span>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )
                                })()}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* ── 属性约束 子Tab（AND/OR复合条件）── */}
                {constraintSubTab === "attr" && (
                <div className="flex-1 overflow-auto px-4 py-3 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 text-[11px] text-[#8c8c8c]">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#52c41a] inline-block" />
                        仅允许：条件成立时，目���只能选匹配属性的物料
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#ff4d4f] inline-block" />
                        禁止：条件成立时，目标禁止选匹配属性的物料
                      </span>
                    </div>
                    <Button size="sm" variant="outline" className="h-7 px-3 text-xs border-[#dce0e8] shrink-0"
                      onClick={addAttrConstraint} disabled={noFeatures}>
                      <Plus className="h-3.5 w-3.5 mr-1" />添加约束规则
                    </Button>
                  </div>
                  {attributeConstraints.length === 0 && !noFeatures && (
                    <div className="flex flex-col items-center justify-center py-14 text-[#bbb]">
                      <div className="text-sm mb-1">暂无属性约束规则</div>
                      <div className="text-xs">点击「添加约束规则」，基于物料属性设置 AND/OR 复合条件约束</div>
                    </div>
                  )}

                  {attributeConstraints.map((ac, acIdx) => (
                    <div
                      key={ac.id}
                      className={cn(
                        "border rounded-xl overflow-hidden transition-opacity",
                        !ac.isActive && "opacity-50",
                        ac.effect === "仅允许" ? "border-[#b7eb8f]" : "border-[#ffccc7]"
                      )}
                    >
                      {/* ── 规则头 ── */}
                      <div className={cn(
                        "flex items-center gap-3 px-4 py-2 border-b",
                        ac.effect === "仅允许"
                          ? "bg-[#f6ffed] border-[#b7eb8f]"
                          : "bg-[#fff1f0] border-[#ffccc7]"
                      )}>
                        <span className="text-xs font-medium text-[#8c8c8c] w-5 shrink-0">{acIdx + 1}</span>
                        <Input
                          value={ac.name}
                          onChange={e => updateAC(acIdx, { name: e.target.value })}
                          placeholder="规则名称（如：大容量内存限制SSD规格）"
                          className="flex-1 h-7 text-xs border-0 bg-transparent px-0 focus-visible:ring-0 placeholder:text-[#bbb] font-medium"
                        />
                        {/* 效果切换 */}
                        <div className="flex items-center gap-1 shrink-0">
                          {(["仅允许", "禁止"] as AttrConstraintEffect[]).map(e => (
                            <button
                              key={e}
                              onClick={() => updateAC(acIdx, { effect: e })}
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[11px] border transition-colors",
                                ac.effect === e
                                  ? e === "仅允许"
                                    ? "bg-[#52c41a] text-white border-[#52c41a]"
                                    : "bg-[#ff4d4f] text-white border-[#ff4d4f]"
                                  : "bg-white text-[#8c8c8c] border-[#d9d9d9] hover:border-[#aaa]"
                              )}
                            >{e}</button>
                          ))}
                        </div>
                        {/* 启用开关 */}
                        <button
                          onClick={() => updateAC(acIdx, { isActive: !ac.isActive })}
                          className={cn("w-8 h-4 rounded-full relative transition-colors shrink-0", ac.isActive ? "bg-[#52c41a]" : "bg-[#dce0e8]")}
                        >
                          <span className={cn("absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform", ac.isActive ? "translate-x-4" : "translate-x-0.5")} />
                        </button>
                        <button onClick={() => deleteAC(acIdx)} className="text-[#ccc] hover:text-red-500 transition-colors shrink-0">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* ── 规则体 ��─ */}
                      <div className="bg-white">

                        {/* 条件区 */}
                        <div className="px-4 pt-3 pb-2">
                          {/* 条件区标题行 */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-[#1677ff] flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#1677ff] inline-block" />
                                触发条件
                              </span>
                              {/* AND / OR 逻辑切换（条件数 &gt;1 时显示） */}
                              {ac.conditions.length > 1 && (
                                <div className="flex items-center gap-0.5 bg-[#f5f5f5] rounded-full p-0.5">
                                  {(["AND", "OR"] as ConditionLogic[]).map(logic => (
                                    <button
                                      key={logic}
                                      onClick={() => updateAC(acIdx, { conditionLogic: logic })}
                                      className={cn(
                                        "px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors",
                                        ac.conditionLogic === logic
                                          ? "bg-[#1677ff] text-white shadow-sm"
                                          : "text-[#8c8c8c] hover:text-[#555]"
                                      )}
                                    >{logic}</button>
                                  ))}
                                </div>
                              )}
                              {ac.conditions.length > 1 && (
                                <span className="text-[11px] text-[#8c8c8c]">
                                  {ac.conditionLogic === "AND" ? "（所有条件同时成立）" : "（任一条件成立）"}
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => addCondition(acIdx)}
                              className="flex items-center gap-1 text-[11px] text-[#1677ff] hover:text-[#0958d9] transition-colors"
                            >
                              <Plus className="h-3 w-3" />添加条件
                            </button>
                          </div>

                          {/* 条件行列表 */}
                          <div className="space-y-2">
                            {ac.conditions.map((cond, condIdx) => {
                              const condKeys = getAttrKeys(cond.featureId)
                              const condVals = getAttrValues(cond.featureId, cond.attrKey)
                              const matchItems = getSubItems(cond.featureId).filter(s =>
                                cond.attrKey && cond.attrValue &&
                                (s.attributes ?? []).some(a => a.key === cond.attrKey && a.value === cond.attrValue)
                              )
                              const previewKey = `${acIdx}-cond-${condIdx}`
                              const isExpanded = expandedPreviews.has(previewKey)
                              return (
                                <div key={cond.id} className="space-y-0">
                                  <div className="flex items-start gap-2">
                                    {/* 逻辑分隔符 */}
                                    {condIdx > 0 && (
                                      <div className="w-8 shrink-0 flex items-center justify-center pt-1.5">
                                        <span className={cn(
                                          "text-[10px] font-bold px-1.5 py-0.5 rounded",
                                          ac.conditionLogic === "AND"
                                            ? "bg-[#e6f4ff] text-[#1677ff]"
                                            : "bg-[#fff7e6] text-[#d46b08]"
                                        )}>
                                          {ac.conditionLogic}
                                        </span>
                                      </div>
                                    )}
                                    {condIdx === 0 && (
                                      <div className="w-8 shrink-0 flex items-center justify-center pt-2">
                                        <span className="text-[10px] text-[#bbb]">当</span>
                                      </div>
                                    )}

                                    {/* 条件内容 */}
                                    <div className={cn(
                                      "flex-1 flex items-center gap-1.5 bg-[#f8faff] border border-[#dce8ff] px-3 py-2 min-w-0 transition-all",
                                      isExpanded ? "rounded-t-lg border-b-0" : "rounded-lg"
                                    )}>
                                      {/* 特征类选择 */}
                                      <Select
                                        value={cond.featureId || "__none__"}
                                        onValueChange={v => {
                                          const feat = featureNodes.find(f => f.id === v)
                                          updateCondition(acIdx, condIdx, {
                                            featureId: v === "__none__" ? "" : v,
                                            featureCode: feat?.materialCode ?? "",
                                            attrKey: "",
                                            attrValue: "",
                                          })
                                        }}
                                      >
                                        <SelectTrigger className="h-6 text-[11px] border-[#dce8ff] bg-white min-w-[110px] max-w-[140px]">
                                          <SelectValue placeholder="特征类" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="__none__" className="text-xs text-[#bbb]">— 特征类 —</SelectItem>
                                          {featureNodes.map(f => (
                                            <SelectItem key={f.id} value={f.id} className="text-xs">
                                              <span className="font-mono text-[#1677ff] mr-1">{f.materialCode}</span>
                                              {f.materialName}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <span className="text-[11px] text-[#8c8c8c] shrink-0">的</span>
                                      {/* 属性名 */}
                                      <Select
                                        value={cond.attrKey || "__none__"}
                                        onValueChange={v => updateCondition(acIdx, condIdx, { attrKey: v === "__none__" ? "" : v, attrValue: "" })}
                                        disabled={!cond.featureId}
                                      >
                                        <SelectTrigger className="h-6 text-[11px] border-[#dce8ff] bg-white min-w-[72px] max-w-[90px]">
                                          <SelectValue placeholder="属性名" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="__none__" className="text-xs text-[#bbb]">属性名</SelectItem>
                                          {condKeys.map(k => <SelectItem key={k} value={k} className="text-xs">{k}</SelectItem>)}
                                          {condKeys.length === 0 && cond.featureId && (
                                            <SelectItem value="__empty__" disabled className="text-xs text-[#bbb]">无属性定义</SelectItem>
                                          )}
                                        </SelectContent>
                                      </Select>
                                      <span className="text-[11px] text-[#8c8c8c] shrink-0">=</span>
                                      {/* 属性值 */}
                                      <Select
                                        value={cond.attrValue || "__none__"}
                                        onValueChange={v => updateCondition(acIdx, condIdx, { attrValue: v === "__none__" ? "" : v })}
                                        disabled={!cond.attrKey}
                                      >
                                        <SelectTrigger className="h-6 text-[11px] border-[#dce8ff] bg-white min-w-[72px] max-w-[90px]">
                                          <SelectValue placeholder="属性值" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="__none__" className="text-xs text-[#bbb]">属性值</SelectItem>
                                          {condVals.map(v => <SelectItem key={v} value={v} className="text-xs">{v}</SelectItem>)}
                                        </SelectContent>
                                      </Select>
                                      {/* 匹配数量徽章（可点击展开） */}
                                      {matchItems.length > 0 && (
                                        <div className="ml-auto flex items-center gap-1.5 shrink-0">
                                          {matchItems.length > 1 && (
                                            <span className="flex items-center gap-0.5 text-[10px] text-[#d46b08] bg-[#fff7e6] border border-[#ffd591] px-1.5 py-0.5 rounded">
                                              <span className="font-bold">!</span>
                                              匹配 {matchItems.length} 件，建议精确到唯一物料
                                            </span>
                                          )}
                                          <button
                                            onClick={() => togglePreview(previewKey)}
                                            className={cn(
                                              "flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded transition-colors",
                                              matchItems.length > 1
                                                ? "text-[#d46b08] bg-[#fff7e6] hover:bg-[#ffd591]/50 border border-[#ffd591]"
                                                : "text-[#4a90d9] bg-[#e6f4ff] hover:bg-[#bae0ff]"
                                            )}
                                          >
                                            {matchItems.length === 1 ? `匹配 1 件` : `查看 ${matchItems.length} 件`}
                                            {isExpanded ? <ChevronUp className="h-2.5 w-2.5" /> : <ChevronDown className="h-2.5 w-2.5" />}
                                          </button>
                                        </div>
                                      )}
                                      {matchItems.length === 0 && cond.attrKey && cond.attrValue && (
                                        <span className="ml-auto text-[10px] text-[#ff4d4f] bg-[#fff1f0] border border-[#ffccc7] px-1.5 py-0.5 rounded shrink-0">无匹配物料</span>
                                      )}
                                    </div>
                                    {/* 删除条件行 */}
                                    {ac.conditions.length > 1 && (
                                      <button
                                        onClick={() => deleteCondition(acIdx, condIdx)}
                                        className="text-[#ccc] hover:text-red-400 transition-colors shrink-0 pt-1.5"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>
                                  {/* 展开的物料预览面板 */}
                                  {isExpanded && matchItems.length > 0 && (
                                    <div className={cn(
                                      "ml-10 border border-t-0 border-[#dce8ff] rounded-b-lg bg-white overflow-hidden",
                                      ac.conditions.length > 1 ? "ml-10" : "ml-10"
                                    )}>
                                      <div className={cn(
                                        "px-3 py-1.5 border-b flex items-center justify-between",
                                        matchItems.length > 1
                                          ? "bg-[#fff7e6] border-[#ffd591]"
                                          : "bg-[#f0f7ff] border-[#dce8ff]"
                                      )}>
                                        <span className={cn(
                                          "text-[10px] font-medium",
                                          matchItems.length > 1 ? "text-[#d46b08]" : "text-[#4a90d9]"
                                        )}>
                                          {matchItems.length > 1
                                            ? `共 ${matchItems.length} 件物料满足条件，规则将同时作用于所有匹配物料`
                                            : `以下 1 件物料满足条件（${cond.attrKey} = ${cond.attrValue}）`}
                                        </span>
                                        {matchItems.length > 1 ? (
                                          <span className="text-[10px] text-[#d46b08]">建议增加属性条件以精确到唯一物料</span>
                                        ) : (
                                          <span className="text-[10px] text-[#8c8c8c]">条件触发时，选中此物料将触发约束</span>
                                        )}
                                      </div>
                                      <div className="divide-y divide-[#f0f0f0]">
                                        {matchItems.map((m, mi) => (
                                          <div key={m.id} className="flex items-center gap-3 px-3 py-2">
                                            <span className="text-[10px] text-[#bbb] w-4 shrink-0">{mi + 1}</span>
                                            <span className="font-mono text-[11px] text-[#1677ff] w-32 shrink-0">{m.materialCode}</span>
                                            <span className="text-[11px] text-[#333] flex-1 truncate">{m.materialName}</span>
                                            {m.specification && (
                                              <span className="text-[10px] text-[#8c8c8c] shrink-0">{m.specification}</span>
                                            )}
                                            {/* 该物料的所有属性标签 */}
                                            <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end max-w-[200px]">
                                              {(m.attributes ?? []).map(a => (
                                                <span
                                                  key={a.key}
                                                  className={cn(
                                                    "text-[9px] px-1.5 py-0.5 rounded border",
                                                    a.key === cond.attrKey && a.value === cond.attrValue
                                                      ? "bg-[#e6f4ff] text-[#1677ff] border-[#91caff] font-medium"
                                                      : "bg-[#fafafa] text-[#8c8c8c] border-[#e5e9ef]"
                                                  )}
                                                >
                                                  {a.key}: {a.value}
                                                </span>
                                              ))}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>

                        {/* 分隔线：条件 → 效果 → 目标 */}
                        <div className="mx-4 flex items-center gap-3 py-1.5">
                          <div className="flex-1 border-t border-dashed border-[#e5e9ef]" />
                          <div className={cn(
                            "flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border",
                            ac.effect === "仅允许"
                              ? "bg-[#f6ffed] text-[#389e0d] border-[#b7eb8f]"
                              : "bg-[#fff1f0] text-[#cf1322] border-[#ffccc7]"
                          )}>
                            <span className="text-base leading-none">→</span>
                            <span>{ac.effect}</span>
                          </div>
                          <div className="flex-1 border-t border-dashed border-[#e5e9ef]" />
                        </div>

                        {/* 目标区 */}
                        <div className="px-4 pt-1 pb-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-semibold flex items-center gap-1.5" style={{ color: ac.effect === "仅允许" ? "#389e0d" : "#cf1322" }}>
                              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: ac.effect === "仅允许" ? "#52c41a" : "#ff4d4f" }} />
                              约束目标（{ac.effect === "仅允许" ? "仅允许" : "禁止"}选配以下属性的物料）
                            </span>
                            <button
                              onClick={() => addTarget(acIdx)}
                              className="flex items-center gap-1 text-[11px] hover:opacity-80 transition-opacity"
                              style={{ color: ac.effect === "仅允许" ? "#389e0d" : "#cf1322" }}
                            >
                              <Plus className="h-3 w-3" />添加目标
                            </button>
                          </div>

                          <div className="space-y-2">
                            {ac.targets.map((tgt, tgtIdx) => {
                              const tgtKeys = getAttrKeys(tgt.featureId)
                              const tgtVals = getAttrValues(tgt.featureId, tgt.attrKey)
                              const tgtAllItems = getSubItems(tgt.featureId)
                              const tgtMatchItems = tgtAllItems.filter(s =>
                                tgt.attrKey && tgt.attrValue &&
                                (s.attributes ?? []).some(a => a.key === tgt.attrKey && a.value === tgt.attrValue)
                              )
                              // "仅允许"时，不匹配的物料也要展示（它们将被禁止）
                              const tgtBlockedItems = ac.effect === "仅允许"
                                ? tgtAllItems.filter(s => !tgtMatchItems.includes(s) && tgt.attrKey && tgt.attrValue)
                                : []
                              // 所有条件特征类 id 集合（目标不能与条件相同）
                              const condFeatureIds = new Set(ac.conditions.map(c => c.featureId).filter(Boolean))
                              const tgtPreviewKey = `${acIdx}-tgt-${tgtIdx}`
                              const isTgtExpanded = expandedPreviews.has(tgtPreviewKey)
                              return (
                                <div key={tgt.id} className="space-y-0">
                                  <div className="flex items-start gap-2">
                                    <div className="w-8 shrink-0 flex items-center justify-center pt-2">
                                      <span className="text-[10px] text-[#8c8c8c]">{tgtIdx === 0 ? "则" : "及"}</span>
                                    </div>
                                    <div className={cn(
                                      "flex-1 flex items-center gap-1.5 border px-3 py-2 min-w-0 transition-all",
                                      isTgtExpanded ? "rounded-t-lg border-b-0" : "rounded-lg",
                                      ac.effect === "仅允许"
                                        ? "bg-[#f6ffed] border-[#b7eb8f]"
                                        : "bg-[#fff1f0] border-[#ffccc7]"
                                    )}>
                                      {/* 目标特征类 */}
                                      <Select
                                        value={tgt.featureId || "__none__"}
                                        onValueChange={v => {
                                          const feat = featureNodes.find(f => f.id === v)
                                          updateTarget(acIdx, tgtIdx, {
                                            featureId: v === "__none__" ? "" : v,
                                            featureCode: feat?.materialCode ?? "",
                                            attrKey: "",
                                            attrValue: "",
                                          })
                                        }}
                                      >
                                        <SelectTrigger className={cn(
                                          "h-6 text-[11px] bg-white min-w-[110px] max-w-[140px]",
                                          ac.effect === "仅允许" ? "border-[#b7eb8f]" : "border-[#ffccc7]"
                                        )}>
                                          <SelectValue placeholder="目标特征类" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="__none__" className="text-xs text-[#bbb]">— 特征类 —</SelectItem>
                                          {featureNodes.filter(f => !condFeatureIds.has(f.id)).map(f => (
                                            <SelectItem key={f.id} value={f.id} className="text-xs">
                                              <span className="font-mono text-[#1677ff] mr-1">{f.materialCode}</span>
                                              {f.materialName}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                      <span className="text-[11px] text-[#8c8c8c] shrink-0">的</span>
                                      {/* 目标属性名 */}
                                      <Select
                                        value={tgt.attrKey || "__none__"}
                                        onValueChange={v => updateTarget(acIdx, tgtIdx, { attrKey: v === "__none__" ? "" : v, attrValue: "" })}
                                        disabled={!tgt.featureId}
                                      >
                                        <SelectTrigger className={cn(
                                          "h-6 text-[11px] bg-white min-w-[72px] max-w-[90px]",
                                          ac.effect === "仅允许" ? "border-[#b7eb8f]" : "border-[#ffccc7]"
                                        )}>
                                          <SelectValue placeholder="属性名" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="__none__" className="text-xs text-[#bbb]">属性名</SelectItem>
                                          {tgtKeys.map(k => <SelectItem key={k} value={k} className="text-xs">{k}</SelectItem>)}
                                          {tgtKeys.length === 0 && tgt.featureId && (
                                            <SelectItem value="__empty__" disabled className="text-xs text-[#bbb]">无属性定义</SelectItem>
                                          )}
                                        </SelectContent>
                                      </Select>
                                      <span className="text-[11px] text-[#8c8c8c] shrink-0">=</span>
                                      {/* 目标属性值 */}
                                      <Select
                                        value={tgt.attrValue || "__none__"}
                                        onValueChange={v => updateTarget(acIdx, tgtIdx, { attrValue: v === "__none__" ? "" : v })}
                                        disabled={!tgt.attrKey}
                                      >
                                        <SelectTrigger className={cn(
                                          "h-6 text-[11px] bg-white min-w-[72px] max-w-[90px]",
                                          ac.effect === "仅允许" ? "border-[#b7eb8f]" : "border-[#ffccc7]"
                                        )}>
                                          <SelectValue placeholder="属性值" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="__none__" className="text-xs text-[#bbb]">属性值</SelectItem>
                                          {tgtVals.map(v => <SelectItem key={v} value={v} className="text-xs">{v}</SelectItem>)}
                                        </SelectContent>
                                      </Select>
                                      {/* 匹配数量徽章（可展开） */}
                                      {tgtMatchItems.length > 0 && (
                                        <div className="ml-auto flex items-center gap-1.5 shrink-0">
                                          {tgtMatchItems.length > 1 && (
                                            <span className="flex items-center gap-0.5 text-[10px] text-[#d46b08] bg-[#fff7e6] border border-[#ffd591] px-1.5 py-0.5 rounded">
                                              <span className="font-bold">!</span>
                                              匹配 {tgtMatchItems.length} 件，建议精确到唯一物料
                                            </span>
                                          )}
                                          <button
                                            onClick={() => togglePreview(tgtPreviewKey)}
                                            className={cn(
                                              "flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded transition-colors",
                                              tgtMatchItems.length > 1
                                                ? "text-[#d46b08] bg-[#fff7e6] border border-[#ffd591] hover:bg-[#ffd591]/50"
                                                : ac.effect === "仅允许"
                                                  ? "text-[#389e0d] bg-[#d9f7be] hover:bg-[#b7eb8f]"
                                                  : "text-[#cf1322] bg-[#ffa39e]/30 hover:bg-[#ffa39e]/50"
                                            )}
                                          >
                                            {tgtMatchItems.length === 1
                                              ? `${ac.effect === "仅允许" ? "允许" : "禁止"} 1 件`
                                              : `查看 ${tgtMatchItems.length} 件`}
                                            {isTgtExpanded ? <ChevronUp className="h-2.5 w-2.5" /> : <ChevronDown className="h-2.5 w-2.5" />}
                                          </button>
                                        </div>
                                      )}
                                      {tgtMatchItems.length === 0 && tgt.attrKey && tgt.attrValue && (
                                        <span className="ml-auto text-[10px] text-[#ff4d4f] bg-[#fff1f0] border border-[#ffccc7] px-1.5 py-0.5 rounded shrink-0">无匹配物料</span>
                                      )}
                                    </div>
                                    {/* 删除目标行 */}
                                    {ac.targets.length > 1 && (
                                      <button
                                        onClick={() => deleteTarget(acIdx, tgtIdx)}
                                        className="text-[#ccc] hover:text-red-400 transition-colors shrink-0 pt-1.5"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    )}
                                  </div>

                                  {/* 展开的目标物料预览面板 */}
                                  {isTgtExpanded && tgtMatchItems.length > 0 && (
                                    <div className="ml-10 border border-t-0 rounded-b-lg overflow-hidden" style={{ borderColor: ac.effect === "仅允许" ? "#b7eb8f" : "#ffccc7" }}>
                                      {/* 允许的物料 */}
                                      <div className={cn(
                                        "px-3 py-1.5 border-b flex items-center justify-between",
                                        tgtMatchItems.length > 1
                                          ? "bg-[#fff7e6] border-[#ffd591]"
                                          : ac.effect === "仅允许" ? "bg-[#f6ffed] border-[#b7eb8f]" : "bg-[#fff1f0] border-[#ffccc7]"
                                      )}>
                                        <span className="text-[10px] font-medium" style={{ color: tgtMatchItems.length > 1 ? "#d46b08" : ac.effect === "仅允许" ? "#389e0d" : "#cf1322" }}>
                                          {tgtMatchItems.length > 1
                                            ? `共 ${tgtMatchItems.length} 件物料将被${ac.effect === "仅允许" ? "允许" : "禁止"}，建议精确到唯一物料`
                                            : `以下 1 件物料将被${ac.effect === "仅允许" ? "允许" : "禁止"}选配（${tgt.attrKey} = ${tgt.attrValue}）`}
                                        </span>
                                        {tgtMatchItems.length > 1 ? (
                                          <span className="text-[10px] text-[#d46b08]">增加约束属性条件可精确定位</span>
                                        ) : ac.effect === "仅允许" && tgtBlockedItems.length > 0 ? (
                                          <span className="text-[10px] text-[#ff4d4f]">另有 {tgtBlockedItems.length} 件将被禁止</span>
                                        ) : null}
                                      </div>
                                      <div className="divide-y divide-[#f0f0f0] bg-white">
                                        {tgtMatchItems.map((m, mi) => (
                                          <div key={m.id} className="flex items-center gap-3 px-3 py-2">
                                            <span className="text-[10px] text-[#bbb] w-4 shrink-0">{mi + 1}</span>
                                            <span className={cn(
                                              "w-2 h-2 rounded-full shrink-0",
                                              ac.effect === "仅允许" ? "bg-[#52c41a]" : "bg-[#ff4d4f]"
                                            )} />
                                            <span className="font-mono text-[11px] text-[#1677ff] w-32 shrink-0">{m.materialCode}</span>
                                            <span className="text-[11px] text-[#333] flex-1 truncate">{m.materialName}</span>
                                            {m.specification && (
                                              <span className="text-[10px] text-[#8c8c8c] shrink-0">{m.specification}</span>
                                            )}
                                            <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end max-w-[200px]">
                                              {(m.attributes ?? []).map(a => (
                                                <span
                                                  key={a.key}
                                                  className={cn(
                                                    "text-[9px] px-1.5 py-0.5 rounded border",
                                                    a.key === tgt.attrKey && a.value === tgt.attrValue
                                                      ? ac.effect === "仅允许"
                                                        ? "bg-[#d9f7be] text-[#389e0d] border-[#b7eb8f] font-medium"
                                                        : "bg-[#ffa39e]/30 text-[#cf1322] border-[#ffccc7] font-medium"
                                                      : "bg-[#fafafa] text-[#8c8c8c] border-[#e5e9ef]"
                                                  )}
                                                >
                                                  {a.key}: {a.value}
                                                </span>
                                              ))}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                      {/* 仅允许时：展示将被禁止的其余物料 */}
                                      {ac.effect === "仅允许" && tgtBlockedItems.length > 0 && (
                                        <>
                                          <div className="px-3 py-1.5 bg-[#fff1f0] border-t border-[#ffccc7] flex items-center">
                                            <span className="text-[10px] text-[#cf1322] font-medium">
                                              以下 {tgtBlockedItems.length} 件物料将被禁止选配（不满足 {tgt.attrKey} = {tgt.attrValue}）
                                            </span>
                                          </div>
                                          <div className="divide-y divide-[#f0f0f0] bg-white">
                                            {tgtBlockedItems.map((m, mi) => (
                                              <div key={m.id} className="flex items-center gap-3 px-3 py-2 opacity-60">
                                                <span className="text-[10px] text-[#bbb] w-4 shrink-0">{mi + 1}</span>
                                                <span className="w-2 h-2 rounded-full bg-[#ff4d4f] shrink-0" />
                                                <span className="font-mono text-[11px] text-[#8c8c8c] w-32 shrink-0 line-through">{m.materialCode}</span>
                                                <span className="text-[11px] text-[#8c8c8c] flex-1 truncate line-through">{m.materialName}</span>
                                                {m.specification && (
                                                  <span className="text-[10px] text-[#bbb] shrink-0">{m.specification}</span>
                                                )}
                                                <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end max-w-[200px]">
                                                  {(m.attributes ?? []).map(a => (
                                                    <span key={a.key} className="text-[9px] px-1.5 py-0.5 rounded border bg-[#fafafa] text-[#bbb] border-[#e5e9ef]">
                                                      {a.key}: {a.value}
                                                    </span>
                                                  ))}
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>

                      {/* 规则描述（底部）*/}
                      <div className="px-4 py-2 border-t border-[#f5f5f5] bg-[#fafafa] flex items-center gap-2">
                        <span className="text-[10px] text-[#bbb] shrink-0">备注说明</span>
                        <Input
                          value={ac.description}
                          onChange={e => updateAC(acIdx, { description: e.target.value })}
                          placeholder="可填写该规则的业务说明..."
                          className="flex-1 h-6 text-[11px] border-0 bg-transparent px-0 focus-visible:ring-0 placeholder:text-[#d9d9d9]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
                )}
              </div>
            )
          })()}
        </div>

        {/* 底部操作 */}
        <div className="px-5 py-3 border-t border-[#e5e9ef] bg-[#fafafa] flex items-center justify-between">
          <div className="flex gap-2">
            {activeTab !== "basic" && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-4 text-xs border-[#dce0e8]"
                onClick={() => setActiveTab(activeTab === "constraint" ? "bom" : "basic")}
              >
                上一步
              </Button>
            )}
            {activeTab !== "constraint" && (
              <Button
                size="sm"
                className="h-8 px-4 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
                onClick={() => setActiveTab(activeTab === "basic" ? "bom" : "constraint")}
              >
                下一步
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-4 text-xs border-[#dce0e8]"
              onClick={onClose}
            >
              取消
            </Button>
            <Button
              size="sm"
              className="h-8 px-5 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
              onClick={handleSave}
            >
              {mode === "create" ? "保存（创建��）" : "保存修改"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* BOM子项物料选择弹窗 */}
    <BOMMaterialPickerDialog
      open={pickerOpen}
      onOpenChange={v => {
        setPickerOpen(v)
        if (!v) setPickerTargetId(null)
      }}
      onConfirm={mats => {
        const mat = mats[0]
        if (!mat || !pickerTargetId) return
        const attrMap: Record<string, MaterialAttrType> = {
          "外购": "外购", "自制": "自制", "虚拟": "虚项",
        }
        setBomItems(prev => {
          const fill = (items: BOMChildItem[]): BOMChildItem[] =>
            items.map(item => {
              if (item.id === pickerTargetId) {
                return {
                  ...item,
                  materialCode: mat.code,
                  materialName: mat.name,
                  specification: mat.spec,
                  materialAttr: attrMap[mat.property] ?? "外购",
                  unit: mat.unit || item.unit,
                }
              }
              if (item.subItems) return { ...item, subItems: fill(item.subItems) }
              return item
            })
          return fill(prev)
        })
        setPickerTargetId(null)
      }}
    />


    </>
  )
}
