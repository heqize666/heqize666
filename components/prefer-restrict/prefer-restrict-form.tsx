"use client"

import { useState, useEffect, useRef } from "react"
import { Plus, Trash2, Search, Upload, X, ChevronDown } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { PreferRestrictRecord, PreferRestrictStatus } from "./prefer-restrict-page"
import {
  FlowApprovalSection,
  CurrentNodeBadge,
  DEMO_APPROVAL_NODES,
  deriveFlowStatus,
  ApprovalNode,
} from "@/components/material-cert-flow/flow-approval-section"
import type { FlowStatus } from "@/components/material-cert-flow/flow-approval-section"
import { MaterialPickerDialog, type FlowMaterial } from "@/components/material-cert-flow/material-picker-dialog"

// ── 工具组件 ──────────────────────────────────────────────────────

function SectionTitle({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 mb-4 pb-1.5 border-b-2 border-[#e6a817]">
      <span className="text-sm font-semibold text-[#262626]">{label}</span>
    </div>
  )
}

function FieldLabel({ label, required }: { label: string; required?: boolean }) {
  return (
    <label className="text-xs text-[#595959] whitespace-nowrap">
      {required && <span className="text-[#ff4d4f] mr-0.5">*</span>}
      {label}
    </label>
  )
}

function ReadonlyField({ value }: { value: string }) {
  return (
    <div className="h-8 px-3 flex items-center text-xs text-[#1677ff] bg-[#fafafa] border border-[#d9d9d9] rounded min-w-0">
      {value || <span className="text-[#bfbfbf]">-</span>}
    </div>
  )
}

function TextInput({
  value, onChange, placeholder, readonly,
}: { value: string; onChange?: (v: string) => void; placeholder?: string; readonly?: boolean }) {
  if (readonly) return <ReadonlyField value={value} />
  return (
    <input
      value={value}
      onChange={e => onChange?.(e.target.value)}
      placeholder={placeholder}
      className="h-8 w-full px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors"
    />
  )
}

function Textarea({
  value, onChange, placeholder, rows = 3, required,
}: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; required?: boolean }) {
  return (
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full px-3 py-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors resize-none"
    />
  )
}

function SearchInput({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder?: string
}) {
  return (
    <div className="flex gap-1">
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? "搜索选择"}
        className="h-8 flex-1 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors min-w-0"
      />
      <button type="button" className="h-8 px-2 border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0">
        <Search className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

function RadioGroup({ value, onChange, options, disabled }: {
  value: string; onChange: (v: string) => void; options: string[]; disabled?: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 min-h-[32px]">
      {options.map(opt => (
        <label key={opt} className={`flex items-center gap-1.5 text-xs cursor-pointer ${disabled ? "opacity-50 pointer-events-none" : ""}`}>
          <input
            type="radio"
            name={`radio-${options.join("")}`}
            value={opt}
            checked={value === opt}
            onChange={() => onChange(opt)}
            className="accent-[#1677ff]"
            disabled={disabled}
          />
          {opt}
        </label>
      ))}
    </div>
  )
}

function UploadArea({ label, onFileSelect }: { label?: string; onFileSelect?: (name: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<string[]>([])
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFiles(prev => [...prev, file.name])
      onFileSelect?.(file.name)
    }
  }
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="h-8 px-3 text-xs border border-dashed border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors flex items-center gap-1.5 text-[#595959] w-fit"
      >
        <Upload className="w-3.5 h-3.5" />
        {label ?? "点击上传"}（最大30M/个）
      </button>
      <input type="file" ref={ref} className="hidden" onChange={handleChange} />
      {files.map((f, i) => (
        <div key={i} className="flex items-center gap-1 text-xs text-[#1677ff]">
          <span className="truncate max-w-[200px]">{f}</span>
          <button type="button" onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))} className="text-[#8c8c8c] hover:text-[#ff4d4f]">
            <X className="w-3 h-3" />
          </button>
        </div>
      ))}
    </div>
  )
}

// ── 物料信息表格 ──────────────────────────────────────────────────

interface MatRow {
  id: string
  // 更改前物料
  beforeCode: string
  beforeName: string
  beforeSpec: string
  beforeBrand: string
  beforeCat1: string
  beforeCat2: string
  beforeCat3: string
  beforeProperty: string
  beforePnLevel: string
  beforeCertStatus: string
  // 可替代
  canReplace: string
  replaceCode: string
  replaceName: string
  replaceSpec: string
  replaceBrand: string
  replaceCat1: string
  replaceCat2: string
  replaceCat3: string
  replaceProperty: string
  replacePnLevel: string
  replaceCertStatus: string
  // 额外只读
  allowPurchase: string
  allowProduce: string
  preferStatus: string
  inProductQty: string
  onWayQty: string
  stockQty: string
}

const emptyRow = (): MatRow => ({
  id: Date.now().toString() + Math.random(),
  beforeCode: "", beforeName: "", beforeSpec: "", beforeBrand: "",
  beforeCat1: "", beforeCat2: "", beforeCat3: "", beforeProperty: "",
  beforePnLevel: "", beforeCertStatus: "",
  canReplace: "否",
  replaceCode: "", replaceName: "", replaceSpec: "", replaceBrand: "",
  replaceCat1: "", replaceCat2: "", replaceCat3: "", replaceProperty: "",
  replacePnLevel: "", replaceCertStatus: "",
  allowPurchase: "", allowProduce: "", preferStatus: "",
  inProductQty: "", onWayQty: "", stockQty: "",
})

// 精简的表头分组
const BEFORE_COLS = [
  { key: "beforeCode",       label: "更改前物料编码", w: 140 },
  { key: "beforeName",       label: "更改前名称",     w: 140 },
  { key: "beforeSpec",       label: "更改前规格型号",  w: 140 },
  { key: "beforeBrand",      label: "更改前品牌",     w: 90  },
  { key: "beforeCat1",       label: "一级分类",       w: 80  },
  { key: "beforeCat2",       label: "二级分类",       w: 80  },
  { key: "beforeCat3",       label: "三级分类",       w: 80  },
  { key: "beforeProperty",   label: "物料属性",       w: 70  },
  { key: "beforePnLevel",    label: "PN认证等级",     w: 80  },
  { key: "beforeCertStatus", label: "物料认证状态",   w: 90  },
]
const REPLACE_COLS = [
  { key: "canReplace",         label: "是否可替代",   w: 90  },
  { key: "replaceCode",        label: "可替代物料编码", w: 140 },
  { key: "replaceName",        label: "可替代名称",   w: 130 },
  { key: "replaceSpec",        label: "可替代规格型号", w: 130 },
  { key: "replaceBrand",       label: "可替代品牌",   w: 90  },
  { key: "replaceCat1",        label: "可替代一级分类", w: 90  },
  { key: "replaceCat2",        label: "可替代二级分类", w: 90  },
  { key: "replaceCat3",        label: "可替代三级分类", w: 90  },
  { key: "replaceProperty",    label: "可替代物料属性", w: 90  },
  { key: "replacePnLevel",     label: "可替代PN认证等级", w: 110 },
  { key: "replaceCertStatus",  label: "可替代物料认证状态", w: 120 },
  { key: "allowPurchase",      label: "是否允许采购", w: 90  },
  { key: "allowProduce",       label: "是否允许生产", w: 90  },
  { key: "preferStatus",       label: "优限选状态",  w: 90  },
  { key: "inProductQty",       label: "生产线在制数量", w: 110 },
  { key: "onWayQty",           label: "在途数量",    w: 80  },
  { key: "stockQty",           label: "库存数量",    w: 80  },
]

function CellInput({ value, readonly, onChange }: { value: string; readonly?: boolean; onChange?: (v: string) => void }) {
  if (readonly) {
    return <div className="h-6 px-1 text-xs text-[#1677ff] flex items-center truncate">{value || "-"}</div>
  }
  return (
    <input
      value={value}
      onChange={e => onChange?.(e.target.value)}
      className="h-6 w-full px-1.5 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors"
    />
  )
}

function MaterialTable({
  rows, onAdd, onDelete, onRowChange,
}: {
  rows: MatRow[]
  onAdd: () => void
  onDelete: (id: string) => void
  onRowChange: (id: string, patch: Partial<MatRow>) => void
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerTarget, setPickerTarget] = useState<{ id: string; field: "before" | "replace" } | null>(null)

  const openPicker = (id: string, field: "before" | "replace") => {
    setPickerTarget({ id, field })
    setPickerOpen(true)
  }

  const handlePickerConfirm = (items: FlowMaterial[]) => {
    const m = items[0]
    if (!m || !pickerTarget) return
    if (pickerTarget.field === "before") {
      onRowChange(pickerTarget.id, {
        beforeCode: m.code, beforeName: m.name, beforeSpec: m.spec,
        beforeBrand: m.property, beforeCat1: m.cat1, beforeCat2: m.cat2,
        beforeCat3: m.cat3, beforeProperty: m.property, beforePnLevel: m.pnLevel,
        beforeCertStatus: m.certStatus,
        allowPurchase: "允许", allowProduce: "允许",
        preferStatus: m.preferSelect, stockQty: m.stockQty,
        onWayQty: m.currentApplied, inProductQty: "0",
      })
    } else {
      onRowChange(pickerTarget.id, {
        replaceCode: m.code, replaceName: m.name, replaceSpec: m.spec,
        replaceBrand: m.property, replaceCat1: m.cat1, replaceCat2: m.cat2,
        replaceCat3: m.cat3, replaceProperty: m.property, replacePnLevel: m.pnLevel,
        replaceCertStatus: m.certStatus,
      })
    }
    setPickerTarget(null)
  }

  const totalWidth =
    52 + 40 +
    BEFORE_COLS.reduce((s, c) => s + c.w, 0) +
    REPLACE_COLS.reduce((s, c) => s + c.w, 0)

  return (
    <>
      <MaterialPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onConfirm={handlePickerConfirm} />
      <div className="border border-[#e8e8e8] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table style={{ width: totalWidth, minWidth: "100%" }} className="border-collapse text-xs">
            <thead>
              {/* 分组表头 */}
              <tr className="bg-[#f0f5ff] border-b border-[#d9d9d9]">
                <th className="border-r border-[#d9d9d9] px-2 py-1.5 text-center text-[#595959] font-medium" style={{ width: 52 }}>序号</th>
                <th className="border-r border-[#d9d9d9] px-2 py-1.5 text-center text-[#595959] font-medium" style={{ width: 40 }}>操作</th>
                <th
                  className="border-r border-[#d9d9d9] px-2 py-1.5 text-center text-[#1677ff] font-semibold"
                  colSpan={BEFORE_COLS.length}
                >
                  更改前物料信息
                </th>
                <th
                  className="px-2 py-1.5 text-center text-[#52c41a] font-semibold"
                  colSpan={REPLACE_COLS.length}
                >
                  可替代物料信息
                </th>
              </tr>
              {/* 字段表头 */}
              <tr className="bg-[#fafafa] border-b border-[#e8e8e8]">
                <th className="border-r border-[#f0f0f0] px-2 py-1.5 text-[#595959] font-medium text-center" style={{ width: 52 }} />
                <th className="border-r border-[#f0f0f0] px-2 py-1.5 text-[#595959] font-medium text-center" style={{ width: 40 }} />
                {BEFORE_COLS.map(col => (
                  <th key={col.key} style={{ width: col.w, minWidth: col.w }}
                    className="border-r border-[#f0f0f0] px-2 py-1.5 text-left text-[#595959] font-medium whitespace-nowrap">
                    {col.key === "beforeCode" && <span className="text-[#ff4d4f] mr-0.5">*</span>}
                    {col.label}
                  </th>
                ))}
                {REPLACE_COLS.map(col => (
                  <th key={col.key} style={{ width: col.w, minWidth: col.w }}
                    className="border-r border-[#f0f0f0] last:border-r-0 px-2 py-1.5 text-left text-[#595959] font-medium whitespace-nowrap">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={row.id} className="border-b border-[#f0f0f0] last:border-b-0 hover:bg-[#fafafa]">
                  {/* 序号 */}
                  <td className="border-r border-[#f0f0f0] px-2 py-1.5 text-center text-[#8c8c8c]" style={{ width: 52 }}>
                    {idx + 1}
                  </td>
                  {/* 删除 */}
                  <td className="border-r border-[#f0f0f0] px-1 py-1.5 text-center" style={{ width: 40 }}>
                    <button
                      type="button"
                      onClick={() => onDelete(row.id)}
                      className="text-[#ff4d4f] hover:text-[#ff7875] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>

                  {/* 更改前物料编码 — 弹窗选择 */}
                  <td style={{ width: 140 }} className="border-r border-[#f0f0f0] px-1.5 py-1.5">
                    <div className="flex gap-1">
                      <input
                        readOnly value={row.beforeCode} placeholder="点击选择物料"
                        className="h-6 flex-1 border border-[#d9d9d9] rounded px-1.5 text-xs bg-white cursor-pointer min-w-0 text-[#1677ff]"
                        onClick={() => openPicker(row.id, "before")}
                      />
                      <button type="button" onClick={() => openPicker(row.id, "before")}
                        className="h-6 px-1 border border-[#1677ff] text-[#1677ff] rounded hover:bg-[#e6f4ff] transition-colors shrink-0">
                        <Search size={10} />
                      </button>
                    </div>
                  </td>

                  {/* 更改前其他只读字段 */}
                  {BEFORE_COLS.slice(1).map(col => (
                    <td key={col.key} style={{ width: col.w }} className="border-r border-[#f0f0f0] px-1.5 py-1.5">
                      <CellInput value={(row as Record<string, string>)[col.key]} readonly />
                    </td>
                  ))}

                  {/* 是否可替代 */}
                  <td style={{ width: 90 }} className="border-r border-[#f0f0f0] px-2 py-1.5">
                    <div className="flex gap-2">
                      {["是", "否"].map(opt => (
                        <label key={opt} className="flex items-center gap-1 text-[10px] cursor-pointer">
                          <input
                            type="radio"
                            value={opt}
                            checked={row.canReplace === opt}
                            onChange={() => onRowChange(row.id, { canReplace: opt })}
                            className="accent-[#1677ff]"
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                  </td>

                  {/* 可替代物料编码 */}
                  <td style={{ width: 140 }} className="border-r border-[#f0f0f0] px-1.5 py-1.5">
                    {row.canReplace === "是" ? (
                      <div className="flex gap-1">
                        <input
                          readOnly value={row.replaceCode} placeholder="点击选择物料"
                          className="h-6 flex-1 border border-[#d9d9d9] rounded px-1.5 text-xs bg-white cursor-pointer min-w-0 text-[#1677ff]"
                          onClick={() => openPicker(row.id, "replace")}
                        />
                        <button type="button" onClick={() => openPicker(row.id, "replace")}
                          className="h-6 px-1 border border-[#1677ff] text-[#1677ff] rounded hover:bg-[#e6f4ff] transition-colors shrink-0">
                          <Search size={10} />
                        </button>
                      </div>
                    ) : (
                      <CellInput value={row.replaceCode} readonly />
                    )}
                  </td>

                  {/* 可替代其他只读字段 */}
                  {REPLACE_COLS.slice(2).map(col => (
                    <td key={col.key} style={{ width: col.w }} className="border-r border-[#f0f0f0] last:border-r-0 px-1.5 py-1.5">
                      <CellInput value={(row as Record<string, string>)[col.key]} readonly />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          onClick={onAdd}
          className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-[#1677ff] hover:bg-[#e6f4ff] border-t border-[#e8e8e8] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />添加物料
        </button>
      </div>
    </>
  )
}

// ── Props & 主组件 ─────────────────────────────────────────────────

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  initialData: PreferRestrictRecord | null
  onSave: (data: Omit<PreferRestrictRecord, "id" | "status">) => void
  onStatusChange?: (id: string, status: PreferRestrictStatus) => void
}

const TODAY = new Date().toISOString().split("T")[0]

const PURCHASE_RISK_OPTS = ["财务风险", "供应风险", "成本风险", "售后风险", "切换风险", "其他风险"]

export function PreferRestrictFormDialog({ open, onOpenChange, initialData, onSave, onStatusChange }: Props) {
  // ── 流程状态 ──────────────────────────────────────────────────────
  const [approvalNodes, setApprovalNodes] = useState<ApprovalNode[]>(DEMO_APPROVAL_NODES)
  const [flowStatus, setFlowStatus] = useState<FlowStatus>(initialData?.status ?? "草稿")

  const handleNodesChange = (nodes: ApprovalNode[]) => {
    setApprovalNodes(nodes)
    const s = deriveFlowStatus(nodes)
    setFlowStatus(s)
    if (initialData) onStatusChange?.(initialData.id, s as PreferRestrictStatus)
  }

  const handleSubmitFlow = () => {
    const reset = DEMO_APPROVAL_NODES.map((node, i) => ({
      ...node,
      approvers: node.approvers.map((a, j) => ({
        ...a,
        status: (i === 0 && j === 0 ? "processing" : "pending") as ApprovalNode["approvers"][0]["status"],
        comment: "", approvedAt: undefined, duration: undefined,
      })),
    }))
    setApprovalNodes(reset)
    setFlowStatus("审核中")
    if (initialData) onStatusChange?.(initialData.id, "审核中")
  }

  // ── 基本信息 ──────────────────────────────────────────────────────
  const [form, setForm] = useState({
    urgency: "正常",
    applicant: "王星星",
    applyDate: TODAY,
    empNo: "10001402",
    post: "数字化运维工程师",
    company: "拉普拉斯集团",
    dept: "集团数智化/运维部",
    bizOrg: "拉普拉斯集团",
  })

  // ── 业务信息 ──────────────────────────────────────────────────────
  const [biz, setBiz] = useState({
    materialApplyType: "优选",
    forbidType: "",
    reason: "",
  })

  // ── 采购填写 ──────────────────────────────────────────────────────
  const [purchase, setPurchase] = useState({
    riskType: "",
    financialAdvice: "",
    supplyAdvice: "",
    costAdvice: "",
    afterSaleAdvice: "",
    switchAdvice: "",
    otherAdvice: "",
  })

  // ── SQE填写 ───────────────────────────────────────────────────────
  const [sqe, setSqe] = useState({
    qualityDesc: "",
    qualityExecContent: "",
    qualityExecStatus: "",
  })

  // ── 仓库确认 ──────────────────────────────────────────────────────
  const [warehouse, setWarehouse] = useState({
    actualQty: "",
    execContent: "",
    execStatus: "",
  })

  // ── 生产确认 ──────────────────────────────────────────────────────
  const [production, setProduction] = useState({
    inProductQty: "",
    execContent: "",
    execStatus: "",
  })

  // ── 其他信息 ──────────────────────────────────────────────────────
  const [other, setOther] = useState({
    relatedProcess: "",
  })

  // ── 物料表格 ──────────────────────────────────────────────────────
  const [matRows, setMatRows] = useState<MatRow[]>([emptyRow()])

  // 初始化
  useEffect(() => {
    if (initialData) {
      setForm(f => ({
        ...f,
        urgency: initialData.urgency,
        applicant: initialData.applicant,
        applyDate: initialData.applyDate,
        empNo: initialData.empNo,
        post: initialData.post,
        company: initialData.company,
        dept: initialData.dept,
        bizOrg: initialData.bizOrg,
      }))
      setBiz(b => ({
        ...b,
        materialApplyType: initialData.materialApplyType,
        forbidType: initialData.forbidType,
        reason: initialData.reason,
      }))
      setFlowStatus(initialData.status)
    } else {
      setForm({
        urgency: "正常", applicant: "王星星", applyDate: TODAY,
        empNo: "10001402", post: "数字化运维工程师",
        company: "拉普拉斯集团", dept: "集团数智化/运维部", bizOrg: "拉普拉斯集团",
      })
      setBiz({ materialApplyType: "优选", forbidType: "", reason: "" })
      setFlowStatus("草稿")
    }
    setApprovalNodes(DEMO_APPROVAL_NODES)
    setMatRows([emptyRow()])
  }, [initialData, open])

  const autoTitle = `物料优限禁选申请单-${form.applicant}-${form.applyDate}`
  const serialNo = initialData?.serialNo ?? "(保存后生成)"

  const isForbidType = biz.materialApplyType === "禁选" || biz.materialApplyType === "禁用"

  const handleSave = () => {
    onSave({
      serialNo,
      title: autoTitle,
      urgency: form.urgency,
      applicant: form.applicant,
      applyDate: form.applyDate,
      empNo: form.empNo,
      post: form.post,
      company: form.company,
      dept: form.dept,
      bizOrg: form.bizOrg,
      materialApplyType: biz.materialApplyType,
      forbidType: biz.forbidType,
      reason: biz.reason,
    })
  }

  const setF = (k: keyof typeof form) => (v: string) => setForm(f => ({ ...f, [k]: v }))
  const setB = (k: keyof typeof biz) => (v: string) => setBiz(b => ({ ...b, [k]: v }))
  const setP = (k: keyof typeof purchase) => (v: string) => setPurchase(p => ({ ...p, [k]: v }))
  const setSQ = (k: keyof typeof sqe) => (v: string) => setSqe(s => ({ ...s, [k]: v }))
  const setW = (k: keyof typeof warehouse) => (v: string) => setWarehouse(w => ({ ...w, [k]: v }))
  const setPr = (k: keyof typeof production) => (v: string) => setProduction(p => ({ ...p, [k]: v }))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0 !rounded-none"
        style={{ width: "100vw", height: "100vh", maxWidth: "100vw", maxHeight: "100vh" }}
      >
        <DialogHeader className="px-6 py-3 border-b border-[#e8e8e8] flex-shrink-0 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <DialogTitle className="text-sm font-semibold text-[#262626]">物料优限禁选申请单</DialogTitle>
              {initialData && flowStatus === "审核中" && (
                <CurrentNodeBadge nodeName={
                  approvalNodes.find(n => n.approvers.some(a => a.status === "processing"))?.nodeName ?? "审核中"
                } />
              )}
            </div>
            <span className="text-xs text-[#8c8c8c]">流水号：<span className="text-[#1677ff]">{serialNo}</span></span>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto bg-[#f5f5f5]">
          <div className="max-w-[1400px] mx-auto px-6 py-4 flex flex-col gap-4">

            {/* ── 基本信息 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="基本信息" />
              <div className="grid grid-cols-2 gap-x-10 gap-y-3">
                {/* 左列 */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <FieldLabel label="标题" required />
                    <div className="flex-1">
                      <ReadonlyField value={autoTitle} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldLabel label="申请人" />
                    <div className="flex-1">
                      <ReadonlyField value={form.applicant} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldLabel label="所属工号" />
                    <div className="flex-1">
                      <ReadonlyField value={form.empNo} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldLabel label="所属公司" />
                    <div className="flex-1">
                      <ReadonlyField value={form.company} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldLabel label="所属部门" />
                    <div className="flex-1">
                      <ReadonlyField value={form.dept} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldLabel label="业务组织" />
                    <div className="flex-1">
                      <SearchInput value={form.bizOrg} onChange={setF("bizOrg")} placeholder="搜索选择业务组织" />
                    </div>
                  </div>
                </div>
                {/* 右列 */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <FieldLabel label="紧急程度" required />
                    <RadioGroup
                      value={form.urgency}
                      onChange={setF("urgency")}
                      options={["正常", "重要", "紧急", "要命"]}
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldLabel label="申请日期" />
                    <div className="flex-1">
                      <ReadonlyField value={form.applyDate} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <FieldLabel label="所属岗位" />
                    <div className="flex-1">
                      <ReadonlyField value={form.post} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── 业务信息 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="业务信息" />
              <div className="grid grid-cols-2 gap-x-10 gap-y-4">
                <div className="flex items-start gap-3">
                  <FieldLabel label="物料申请类型" required />
                  <RadioGroup
                    value={biz.materialApplyType}
                    onChange={v => {
                      setB("materialApplyType")(v)
                      if (v !== "禁选" && v !== "禁用") setB("forbidType")("")
                    }}
                    options={["优选", "限选", "禁选", "禁用", "禁购"]}
                  />
                </div>

                <div className="flex items-start gap-3">
                  <FieldLabel label="禁选/禁用类型" required={isForbidType} />
                  <div className="flex-1">
                    <select
                      value={biz.forbidType}
                      onChange={e => setB("forbidType")(e.target.value)}
                      disabled={!isForbidType}
                      className={`h-8 w-full px-3 text-xs border border-[#d9d9d9] rounded outline-none transition-colors bg-white
                        ${isForbidType ? "focus:border-[#1677ff]" : "opacity-50 cursor-not-allowed"}`}
                    >
                      <option value="">请选择</option>
                      {["供应商退出/停产/物料停用", "公司物料停用", "一物多码", "品质红线/质量问题"].map(o => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-start gap-3 col-span-2">
                  <FieldLabel label="优限禁选理由说明" required />
                  <div className="flex-1">
                    <Textarea
                      value={biz.reason}
                      onChange={setB("reason")}
                      placeholder="请输入优限禁选理由说明"
                      rows={3}
                    />
                  </div>
                </div>

                <div className="flex items-start gap-3 col-span-2">
                  <FieldLabel label="上传优限禁选证据" />
                  <UploadArea label="点击上传优限禁选证据" />
                </div>
              </div>
            </div>

            {/* ── 物料信息（表格） ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="物料信息（表格）" />
              <MaterialTable
                rows={matRows}
                onAdd={() => setMatRows(prev => [...prev, emptyRow()])}
                onDelete={id => setMatRows(prev => prev.filter(r => r.id !== id))}
                onRowChange={(id, patch) => setMatRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } : r))}
              />
            </div>

            {/* ── 采购填写 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="采购填写" />
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <FieldLabel label="采购分析与风险评估内容" />
                  <RadioGroup value={purchase.riskType} onChange={setP("riskType")} options={PURCHASE_RISK_OPTS} />
                </div>
                <div className="grid grid-cols-2 gap-x-10 gap-y-3">
                  {[
                    { key: "financialAdvice" as const, label: "财务风险采购处理建议" },
                    { key: "supplyAdvice" as const,    label: "供应风险采购处理建议" },
                    { key: "costAdvice" as const,      label: "成本风险采购处理建议" },
                    { key: "afterSaleAdvice" as const, label: "售后风险采购处理建议" },
                    { key: "switchAdvice" as const,    label: "切换风险采购处理建议" },
                    { key: "otherAdvice" as const,     label: "其他风险采购处理建议" },
                  ].map(({ key, label }) => (
                    <div key={key} className="flex items-start gap-3">
                      <FieldLabel label={label} />
                      <div className="flex-1">
                        <Textarea value={purchase[key]} onChange={setP(key)} placeholder={`请输入${label}`} rows={2} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── SQE填写 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="SQE填写" />
              <div className="grid grid-cols-2 gap-x-10 gap-y-3">
                <div className="flex items-start gap-3">
                  <FieldLabel label="质量表现描述" />
                  <div className="flex-1">
                    <Textarea value={sqe.qualityDesc} onChange={setSQ("qualityDesc")} placeholder="请输入质量表现描述" rows={3} />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FieldLabel label="品质执行内容" />
                  <div className="flex-1">
                    <Textarea value={sqe.qualityExecContent} onChange={setSQ("qualityExecContent")} placeholder="请输入品质执行内容" rows={3} />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FieldLabel label="质量表现上传证据附件" />
                  <UploadArea label="点击上传质量证据" />
                </div>
                <div className="flex items-start gap-3">
                  <FieldLabel label="品质执行情况描述" />
                  <div className="flex-1">
                    <Textarea value={sqe.qualityExecStatus} onChange={setSQ("qualityExecStatus")} placeholder="请输入品质执行情况描述" rows={3} />
                  </div>
                </div>
              </div>
            </div>

            {/* ── 仓库确认 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="仓库确认" />
              <div className="grid grid-cols-2 gap-x-10 gap-y-3">
                <div className="flex items-center gap-3">
                  <FieldLabel label="仓库实际物料数量" />
                  <div className="flex-1">
                    <TextInput value={warehouse.actualQty} onChange={setW("actualQty")} placeholder="请输入数量" />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FieldLabel label="仓库执行内容" />
                  <div className="flex-1">
                    <Textarea value={warehouse.execContent} onChange={setW("execContent")} placeholder="请输入仓库执行内容" rows={3} />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FieldLabel label="仓库执行情况描述" />
                  <div className="flex-1">
                    <Textarea value={warehouse.execStatus} onChange={setW("execStatus")} placeholder="请输入仓库执行情况描述" rows={3} />
                  </div>
                </div>
              </div>
            </div>

            {/* ── 生产确认 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="生产确认" />
              <div className="grid grid-cols-2 gap-x-10 gap-y-3">
                <div className="flex items-center gap-3">
                  <FieldLabel label="在制数量" />
                  <div className="flex-1">
                    <TextInput value={production.inProductQty} onChange={setPr("inProductQty")} placeholder="请输入在制数量" />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FieldLabel label="生产执行内容" />
                  <div className="flex-1">
                    <Textarea value={production.execContent} onChange={setPr("execContent")} placeholder="请输入生产执行内容" rows={3} />
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FieldLabel label="生产执行情况描述" />
                  <div className="flex-1">
                    <Textarea value={production.execStatus} onChange={setPr("execStatus")} placeholder="请输入生产执行情况描述" rows={3} />
                  </div>
                </div>
              </div>
            </div>

            {/* ── 其他信息 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="其他信息" />
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <FieldLabel label="相关附件" />
                  <UploadArea label="点击上传相关附件" />
                </div>
                <div className="flex items-center gap-3">
                  <FieldLabel label="相关文档" />
                  <Button variant="outline" size="sm" className="h-7 px-3 text-xs gap-1">
                    选择系统文档（OIDS/PDM）
                  </Button>
                </div>
                <div className="flex items-center gap-3">
                  <FieldLabel label="相关流程" />
                  <div className="w-64">
                    <SearchInput value={other.relatedProcess} onChange={v => setOther(o => ({ ...o, relatedProcess: v }))} placeholder="搜索关联流程" />
                  </div>
                </div>
              </div>
            </div>

            {/* ── 流程审批 ── */}
            {initialData && (
              <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
                <SectionTitle label="流程审批" />
                <FlowApprovalSection nodes={approvalNodes} onNodesChange={handleNodesChange} />
              </div>
            )}
          </div>
        </div>

        {/* ── 底部按钮 ── */}
        <div className="px-6 py-3 border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0 bg-white">
          <div className="flex items-center gap-2">
            {flowStatus === "草稿"   && <span className="text-xs text-[#8c8c8c] bg-[#f5f5f5] px-2 py-1 rounded">草稿</span>}
            {flowStatus === "审核中" && <span className="text-xs text-[#1677ff] bg-[#e6f4ff] px-2 py-1 rounded">审核中</span>}
            {flowStatus === "已完成" && <span className="text-xs text-[#52c41a] bg-[#f6ffed] px-2 py-1 rounded">已完成</span>}
            {flowStatus === "已驳回" && <span className="text-xs text-[#ff4d4f] bg-[#fff1f0] px-2 py-1 rounded">已驳回</span>}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            {(flowStatus === "草稿" || flowStatus === "已驳回") && (
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={handleSave}>
                保存
              </Button>
            )}
            {(flowStatus === "草稿" || flowStatus === "已驳回") && (
              <Button
                size="sm"
                className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
                onClick={() => { handleSave(); handleSubmitFlow() }}
              >
                {flowStatus === "已驳回" ? "重新提交" : "提交流程"}
              </Button>
            )}
            {flowStatus === "审核中" && (
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={handleSave}>
                保存
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
