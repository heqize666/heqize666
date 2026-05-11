"use client"

import { useState, useEffect } from "react"
import { Trash2, Plus, Search } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { SpecialApprovalRecord } from "./special-approval-page"
import { FlowApprovalSection, CurrentNodeBadge, DEMO_APPROVAL_NODES, deriveFlowStatus, ApprovalNode } from "./flow-approval-section"
import type { FlowStatus } from "./flow-approval-section"
import { MaterialPickerDialog, type FlowMaterial } from "./material-picker-dialog"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData: SpecialApprovalRecord | null
  onSave: (data: Omit<SpecialApprovalRecord, "id" | "status">) => void
  onStatusChange?: (id: string, status: FlowStatus, nodes: ApprovalNode[]) => void
}

const today = new Date().toISOString().split("T")[0]

// ── 通用 Field 布局 ─────────────────────────────────────────────
function Field({
  label, required, children, span3, span2,
}: {
  label: string; required?: boolean; children: React.ReactNode; span3?: boolean; span2?: boolean
}) {
  return (
    <div className={`grid grid-cols-[150px_1fr] items-start gap-x-3 gap-y-1 ${span3 ? "col-span-3" : span2 ? "col-span-2" : ""}`}>
      <label className="text-xs text-[#595959] text-right pt-2 leading-none whitespace-nowrap">
        {required && <span className="text-[#ff4d4f] mr-0.5">*</span>}{label}：
      </label>
      <div>{children}</div>
    </div>
  )
}

function SectionTitle({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="w-0.5 h-4 bg-[#1677ff] rounded-full" />
      <span className="text-sm font-semibold text-[#262626]">{label}</span>
    </div>
  )
}

function ReadonlyInput({ value, blue }: { value: string; blue?: boolean }) {
  return (
    <input readOnly value={value} title={value}
      className={`h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs bg-[#f5f5f5] outline-none cursor-not-allowed truncate ${blue ? "text-[#1677ff]" : "text-[#8c8c8c]"}`} />
  )
}

function TextInput({ value, onChange, placeholder, multiline }: {
  value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean
}) {
  if (multiline) {
    return (
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3}
        className="w-full border border-[#d9d9d9] rounded px-2 py-1.5 text-xs outline-none focus:border-[#1677ff] transition-colors resize-none" />
    )
  }
  return (
    <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className="h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors" />
  )
}

function SearchPicker({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder?: string
}) {
  return (
    <div className="flex gap-1">
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder ?? "点击搜索按钮后手动查找选择"}
        className="h-7 flex-1 border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors min-w-0" />
      <button type="button"
        className="h-7 px-2 text-[10px] border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0">
        搜索
      </button>
    </div>
  )
}

function RadioGroup({ options, value, onChange }: {
  options: string[]; value: string; onChange: (v: string) => void
}) {
  return (
    <div className="flex items-center gap-4 h-7">
      {options.map(opt => (
        <label key={opt} className="flex items-center gap-1.5 cursor-pointer">
          <input type="radio" checked={value === opt} onChange={() => onChange(opt)}
            className="accent-[#1677ff] w-3.5 h-3.5" />
          <span className="text-xs text-[#262626]">{opt}</span>
        </label>
      ))}
    </div>
  )
}

function SelectInput({ value, onChange, options }: {
  value: string; onChange: (v: string) => void; options: string[]
}) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] bg-white transition-colors">
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function UploadField({ label }: { label: string }) {
  const [file, setFile] = useState<string>("")
  return (
    <div className="flex items-center gap-2">
      <button type="button"
        className="h-7 px-3 text-xs border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0">
        点击上传
      </button>
      {file
        ? <span className="text-xs text-[#1677ff] truncate">{file}</span>
        : <span className="text-xs text-[#bfbfbf]">{label}，最大 30M / 个</span>}
    </div>
  )
}

// ── 物料信息行类型 ───────────────────────────────────────────────
interface MatRow {
  id: string
  materialCode: string
  materialName: string
  spec: string
  cat1: string; cat2: string; cat3: string
  property: string
  pnLevel: string
  certStatus: string
  preferSelect: string
  supplierName: string
  supplierType: string
  supplierTypeOther: string
  supplierStatus: string
  manufacturerName: string
  // 上传附件字段（仅记录文件名）
  qualificationDoc: string
  surveyForm: string
  auditReport: string
  productSpec: string
  reliabilityStd: string
  factoryInspectionStd: string
}

function emptyMatRow(): MatRow {
  return {
    id: String(Date.now() + Math.random()),
    materialCode: "", materialName: "", spec: "",
    cat1: "", cat2: "", cat3: "", property: "", pnLevel: "",
    certStatus: "", preferSelect: "",
    supplierName: "", supplierType: "原厂", supplierTypeOther: "",
    supplierStatus: "新供应", manufacturerName: "",
    qualificationDoc: "", surveyForm: "", auditReport: "",
    productSpec: "", reliabilityStd: "", factoryInspectionStd: "",
  }
}

// 物料表格列定义
const MAT_COLS: { key: string; label: string; width: number; required?: boolean }[] = [
  { key: "seq",                 label: "序号",              width: 52 },
  { key: "materialCode",        label: "物料编码",          width: 160, required: true },
  { key: "materialName",        label: "物料名称",          width: 140 },
  { key: "spec",                label: "规格型号",          width: 140 },
  { key: "cat1",                label: "一级分类",          width: 90 },
  { key: "cat2",                label: "二级分类",          width: 90 },
  { key: "cat3",                label: "三级分类",          width: 90 },
  { key: "property",            label: "物料属��",          width: 90 },
  { key: "pnLevel",             label: "PN认证等级",        width: 90 },
  { key: "certStatus",          label: "当前认证状态（新物料）", width: 140 },
  { key: "preferSelect",        label: "优选限选",          width: 90 },
  { key: "supplierName",        label: "供应商名称",        width: 150 },
  { key: "supplierType",        label: "供应商类型",        width: 120 },
  { key: "supplierTypeOther",   label: "供应商类型其他说明", width: 150 },
  { key: "supplierStatus",      label: "供应商状态",        width: 110 },
  { key: "manufacturerName",    label: "生产商名称",        width: 130 },
  { key: "qualificationDoc",    label: "生产商资质证明",    width: 130 },
  { key: "surveyForm",          label: "生产商调查表",      width: 130 },
  { key: "auditReport",         label: "生产商现场审核报告", width: 150 },
  { key: "productSpec",         label: "生产商产品规格书/图纸", width: 160 },
  { key: "reliabilityStd",      label: "生产商可靠性检验标准", width: 160 },
  { key: "factoryInspectionStd",label: "生产商出厂检验标准", width: 150 },
  { key: "action",              label: "操作",              width: 60 },
]

function TdReadonly({ value }: { value: string }) {
  return (
    <input readOnly value={value} title={value}
      className="h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs bg-[#f5f5f5] text-[#8c8c8c] outline-none cursor-not-allowed truncate" />
  )
}

function TdText({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input value={value} onChange={e => onChange(e.target.value)}
      className="h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors" />
  )
}

function TdSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="h-7 w-full border border-[#d9d9d9] rounded px-1 text-xs outline-none focus:border-[#1677ff] bg-white transition-colors">
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function TdSearch({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-1 w-full">
      <input value={value} onChange={e => onChange(e.target.value)} placeholder="搜索选择"
        className="h-7 flex-1 border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors min-w-0" />
      <button type="button"
        className="h-7 px-1.5 text-[10px] border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0">
        搜
      </button>
    </div>
  )
}

function TdUpload({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-1 w-full">
      <button type="button"
        onClick={() => onChange("文件示例.pdf")}
        className="h-7 px-2 text-[10px] border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0 whitespace-nowrap">
        上传
      </button>
      {value
        ? <span className="text-[10px] text-[#1677ff] truncate">{value}</span>
        : <span className="text-[10px] text-[#bfbfbf] whitespace-nowrap">最大30M</span>}
    </div>
  )
}

function TdMaterialPicker({ value, onPick }: { value: string; onPick: () => void }) {
  return (
    <div className="flex gap-1 w-full">
      <input
        readOnly value={value} placeholder="点击选择物料"
        className="h-7 flex-1 border border-[#d9d9d9] rounded px-2 text-xs outline-none bg-white cursor-pointer min-w-0 text-[#1677ff]"
        onClick={onPick}
      />
      <button type="button" onClick={onPick}
        className="h-7 px-1.5 border border-[#1677ff] text-[#1677ff] rounded hover:bg-[#e6f4ff] transition-colors shrink-0"
        title="选择物料">
        <Search className="w-3 h-3" />
      </button>
    </div>
  )
}

function MaterialTable({
  materials, onChange, onAdd, onDelete,
}: {
  materials: MatRow[]
  onChange: (idx: number, r: MatRow) => void
  onAdd: () => void
  onDelete: (idx: number) => void
}) {
  const totalWidth = MAT_COLS.reduce((s, c) => s + c.width, 0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerTarget, setPickerTarget] = useState<number | null>(null)

  const set = (idx: number, k: keyof MatRow) => (v: string) =>
    onChange(idx, { ...materials[idx], [k]: v })

  const handlePickMaterial = (idx: number) => {
    setPickerTarget(idx)
    setPickerOpen(true)
  }

  const handlePickerConfirm = (items: FlowMaterial[]) => {
    if (pickerTarget === null) return
    const m = items[0]
    if (!m) return
    onChange(pickerTarget, {
      ...materials[pickerTarget],
      materialCode: m.code,
      materialName: m.name,
      spec: m.spec,
      cat1: m.cat1,
      cat2: m.cat2,
      cat3: m.cat3,
      property: m.property,
      pnLevel: m.pnLevel,
      certStatus: m.certStatus,
      preferSelect: m.preferSelect,
    })
    setPickerTarget(null)
  }

  return (
    <>
      <MaterialPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onConfirm={handlePickerConfirm} />
    <div className="border border-[#e8e8e8] rounded overflow-hidden">
      <div className="overflow-x-auto">
        <table style={{ width: totalWidth, minWidth: "100%" }} className="border-collapse text-xs">
          <thead>
            <tr className="bg-[#fafafa] border-b border-[#e8e8e8]">
              {MAT_COLS.map(col => (
                <th key={col.key} style={{ width: col.width, minWidth: col.width }}
                  className="px-2 py-2 text-left font-medium text-[#595959] whitespace-nowrap border-r border-[#f0f0f0] last:border-r-0">
                  {col.required && <span className="text-[#ff4d4f] mr-0.5">*</span>}
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {materials.map((row, idx) => (
              <tr key={row.id} className="border-b border-[#f0f0f0] last:border-b-0 hover:bg-[#fafafa]">
                <td style={{ width: 52 }} className="px-2 py-1.5 text-center text-[#8c8c8c] border-r border-[#f0f0f0]">{idx + 1}</td>
                <td style={{ width: 160 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdMaterialPicker value={row.materialCode} onPick={() => handlePickMaterial(idx)} />
                </td>
                <td style={{ width: 140 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.materialName} /></td>
                <td style={{ width: 140 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.spec} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.cat1} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.cat2} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.cat3} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.property} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.pnLevel} /></td>
                <td style={{ width: 140 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.certStatus} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.preferSelect} /></td>
                {/* 供应商名称 */}
                <td style={{ width: 150 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSearch value={row.supplierName} onChange={set(idx, "supplierName")} />
                </td>
                {/* 供应商类型 */}
                <td style={{ width: 120 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSelect value={row.supplierType} onChange={set(idx, "supplierType")} options={["原厂", "代理", "其他"]} />
                </td>
                {/* 供应商类型其他说明 */}
                <td style={{ width: 150 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  {row.supplierType === "其他"
                    ? <TdText value={row.supplierTypeOther} onChange={set(idx, "supplierTypeOther")} />
                    : <TdReadonly value="—" />}
                </td>
                {/* 供应商状态 */}
                <td style={{ width: 110 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSelect value={row.supplierStatus} onChange={set(idx, "supplierStatus")} options={["新供应", "老供应"]} />
                </td>
                {/* 生产商名称 */}
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdText value={row.manufacturerName} onChange={set(idx, "manufacturerName")} />
                </td>
                {/* 上传字段 */}
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdUpload value={row.qualificationDoc} onChange={set(idx, "qualificationDoc")} />
                </td>
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdUpload value={row.surveyForm} onChange={set(idx, "surveyForm")} />
                </td>
                <td style={{ width: 150 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdUpload value={row.auditReport} onChange={set(idx, "auditReport")} />
                </td>
                <td style={{ width: 160 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdUpload value={row.productSpec} onChange={set(idx, "productSpec")} />
                </td>
                <td style={{ width: 160 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdUpload value={row.reliabilityStd} onChange={set(idx, "reliabilityStd")} />
                </td>
                <td style={{ width: 150 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdUpload value={row.factoryInspectionStd} onChange={set(idx, "factoryInspectionStd")} />
                </td>
                {/* 操作 */}
                <td style={{ width: 60 }} className="px-1.5 py-1.5 text-center">
                  <button type="button" onClick={() => onDelete(idx)}
                    className="text-[#ff4d4f] hover:bg-[#fff1f0] p-1 rounded transition-colors" title="删除">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" onClick={onAdd}
        className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-[#1677ff] hover:bg-[#e6f4ff] border-t border-[#e8e8e8] transition-colors">
        <Plus className="w-3.5 h-3.5" />添加物料
      </button>
    </div>
    </>
  )
}

// ── 主组件 ───────────────────────────────────────────────────────
export function SpecialApprovalFormDialog({ open, onOpenChange, initialData, onSave, onStatusChange }: Props) {
  const [approvalNodes, setApprovalNodes] = useState<ApprovalNode[]>(
    (initialData as any)?.approvalNodes ?? DEMO_APPROVAL_NODES
  )
  const [flowStatus, setFlowStatus] = useState<FlowStatus>(initialData?.status ?? "草稿")

  const handleNodesChange = (nodes: ApprovalNode[]) => {
    setApprovalNodes(nodes)
    const newStatus = deriveFlowStatus(nodes)
    setFlowStatus(newStatus)
    if (initialData) onStatusChange?.(initialData.id, newStatus, nodes)
  }

  const handleSubmitFlow = () => {
    const reset = DEMO_APPROVAL_NODES.map((node, i) => ({
      ...node,
      approvers: node.approvers.map((a, j) => ({
        ...a,
        status: (i === 0 && j === 0 ? "processing" : "pending") as ApprovalNode["approvers"][0]["status"],
        comment: "",
        approvedAt: undefined,
        duration: undefined,
      })),
    }))
    setApprovalNodes(reset)
    setFlowStatus("审核中")
    if (initialData) onStatusChange?.(initialData.id, "审核中", reset)
  }

  const [form, setForm] = useState({
    serialNo: `TEST-${today.replace(/-/g, "")}-0021`,
    reviewLimit: "2H",
    urgency: "正常",
    applicant: "王星星",
    applyDate: today,
    empNo: "10001402",
    position: "数字化运维工程师",
    company: "拉普拉斯集团",
    department: "集团数智化/运维部",
  })
  const [biz, setBiz] = useState({
    specialReason: "",
    riskLevel: "高风险",
    rdEngineer: "",
    purchaseEngineer: "",
    relatedFlow: "",
    signComment: "",
  })
  const [materials, setMaterials] = useState<MatRow[]>([emptyMatRow()])

  useEffect(() => {
    if (initialData) {
      setForm(prev => ({
        ...prev,
        serialNo: initialData.serialNo,
        applicant: initialData.applicant,
        applyDate: initialData.applyDate,
        company: initialData.company,
      }))
      setBiz(prev => ({
        ...prev,
        specialReason: initialData.specialReason,
        riskLevel: initialData.riskLevel,
        rdEngineer: initialData.rdEngineer,
        purchaseEngineer: initialData.purchaseEngineer,
      }))
      setApprovalNodes((initialData as any).approvalNodes ?? DEMO_APPROVAL_NODES)
      setFlowStatus(initialData.status ?? "草稿")
    }
  }, [initialData])

  const setF = (k: keyof typeof form) => (v: string) => setForm(prev => ({ ...prev, [k]: v }))
  const setB = (k: keyof typeof biz) => (v: string) => setBiz(prev => ({ ...prev, [k]: v }))

  const autoTitle = `02_新物料特批申请单-${form.applicant}-${form.applyDate}`

  const updateMaterial = (idx: number, r: MatRow) =>
    setMaterials(prev => prev.map((m, i) => i === idx ? r : m))
  const addMaterial = () => setMaterials(prev => [...prev, emptyMatRow()])
  const deleteMaterial = (idx: number) => setMaterials(prev => prev.filter((_, i) => i !== idx))

  const handleSave = () => {
    onSave({
      serialNo: form.serialNo,
      title: autoTitle,
      applicant: form.applicant,
      applyDate: form.applyDate,
      company: form.company,
      specialReason: biz.specialReason,
      riskLevel: biz.riskLevel as "高风险" | "中风险" | "低风险",
      rdEngineer: biz.rdEngineer,
      purchaseEngineer: biz.purchaseEngineer,
      riskConclusion: "",
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0 !rounded-none"
        style={{ width: "100vw", height: "100vh", maxWidth: "100vw", maxHeight: "100vh" }}
      >
        {/* 顶部标题栏 */}
        <DialogHeader className="px-6 py-3 border-b border-[#e8e8e8] flex-shrink-0 bg-white">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-sm font-semibold text-[#262626]">
              {initialData ? "查看特批流程申请单" : "新建特批流程申请单"}
            </DialogTitle>
            {initialData && flowStatus === "审核中" && (
              <CurrentNodeBadge nodeName={approvalNodes.find(n => n.approvers.some(a => a.status === "processing"))?.nodeName ?? "审核中"} />
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
          <div className="max-w-[1600px] mx-auto px-6 py-5 space-y-5">

            {/* ── 流程审批进度 ── */}
            {initialData && (
              <FlowApprovalSection nodes={approvalNodes} onNodesChange={handleNodesChange} />
            )}

            {/* ── 基本信息 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="基本信息" />
              <div className="grid grid-cols-3 gap-x-8 gap-y-3">
                <Field label="流水号"><ReadonlyInput value={form.serialNo} /></Field>
                <Field label="审核时限"><ReadonlyInput value={form.reviewLimit} /></Field>
                <Field label="紧急程度">
                  <SelectInput value={form.urgency} onChange={setF("urgency")} options={["正常", "重要", "紧急", "要命"]} />
                </Field>
                <Field label="标题" span3>
                  <ReadonlyInput value={autoTitle} />
                </Field>
                <Field label="申请人"><ReadonlyInput value={form.applicant} /></Field>
                <Field label="申请日期"><ReadonlyInput value={form.applyDate} /></Field>
                <Field label="所属工号"><ReadonlyInput value={form.empNo} /></Field>
                <Field label="所属岗位"><ReadonlyInput value={form.position} /></Field>
                <Field label="所属公司"><ReadonlyInput value={form.company} /></Field>
                <Field label="所属部门"><ReadonlyInput value={form.department} /></Field>
              </div>
            </div>

            {/* ── 物料信息 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="物料信息（横向显示，允许添加多条记录）" />
              <MaterialTable
                materials={materials}
                onChange={updateMaterial}
                onAdd={addMaterial}
                onDelete={deleteMaterial}
              />
            </div>

            {/* ── 业务信息 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="业务信息" />
              <div className="space-y-3">

                {/* 申请特批原因说明 独占一行 */}
                <div className="grid grid-cols-[150px_1fr] items-start gap-x-3">
                  <label className="text-xs text-[#595959] text-right pt-2 leading-none whitespace-nowrap">
                    <span className="text-[#ff4d4f] mr-0.5">*</span>申请特批原因说明：
                  </label>
                  <TextInput value={biz.specialReason} onChange={setB("specialReason")}
                    placeholder="必填，文本框，用户手工输入" multiline />
                </div>

                {/* 风险等级 独占一行 */}
                <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                  <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                    <span className="text-[#ff4d4f] mr-0.5">*</span>特批使用风险等级：
                  </label>
                  <RadioGroup
                    options={["高风险", "中风险", "低风险"]}
                    value={biz.riskLevel}
                    onChange={setB("riskLevel")}
                  />
                </div>

                {/* 模板下载 + 签批版上传 各占一列，共两列 */}
                <div className="grid grid-cols-2 gap-x-8">
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      新物料【特批申请说明】<br />（下载模板）：
                    </label>
                    <a href="#" className="text-xs text-[#1677ff] hover:underline">
                      点击下载模板
                    </a>
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      新物料【特批申请说明】<br />（签批版）上传：
                    </label>
                    <UploadField label="点击上传签批版文件，最大 30M / 个" />
                  </div>
                </div>

                {/* 对接工程师 + 相关流程 三列 */}
                <div className="grid grid-cols-3 gap-x-8">
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      <span className="text-[#ff4d4f] mr-0.5">*</span>对接的研发工程师：
                    </label>
                    <SearchPicker value={biz.rdEngineer} onChange={setB("rdEngineer")}
                      placeholder="必填项，点击搜索后手动查找选择" />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      <span className="text-[#ff4d4f] mr-0.5">*</span>对接采购工程师：
                    </label>
                    <SearchPicker value={biz.purchaseEngineer} onChange={setB("purchaseEngineer")}
                      placeholder="必填项，点击搜索后手动查找选择" />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      相关流程物料导入流程：
                    </label>
                    <SearchPicker value={biz.relatedFlow} onChange={setB("relatedFlow")} />
                  </div>
                </div>

                {/* 相关附件 独占一行 */}
                <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                  <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                    相关附件：
                  </label>
                  <div className="flex items-center gap-2">
                    <button type="button"
                      className="h-7 px-3 text-xs border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors">
                      点击上传附件
                    </button>
                    <span className="text-xs text-[#8c8c8c]">点击后提示用户选择本地文件上传，最大 30M / 个</span>
                  </div>
                </div>

              </div>
            </div>

            {/* ── 签字意见 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="签字意见" />
              <div className="grid grid-cols-[130px_1fr] items-start gap-x-3">
                <label className="text-xs text-[#595959] text-right pt-2 leading-none">签字意见：</label>
                <textarea
                  value={biz.signComment}
                  onChange={e => setB("signComment")(e.target.value)}
                  placeholder="富文本框，用户手动输入，除文字外，支持添加表格、图片、附件、流程信息、位置信息等，支持选择常用批示语"
                  rows={4}
                  className="w-full border border-[#d9d9d9] rounded px-2 py-1.5 text-xs outline-none focus:border-[#1677ff] transition-colors resize-none"
                />
              </div>
            </div>

            <div className="h-2" />
          </div>
        </div>

        <div className="px-6 py-3 border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0 bg-white">
          <div className="flex items-center gap-2">
            {flowStatus === "草稿"   && <span className="text-xs text-[#8c8c8c] bg-[#f5f5f5] px-2 py-1 rounded">草稿</span>}
            {flowStatus === "审核中" && <span className="text-xs text-[#1677ff] bg-[#e6f4ff] px-2 py-1 rounded">审核中</span>}
            {flowStatus === "已完成" && <span className="text-xs text-[#52c41a] bg-[#f6ffed] px-2 py-1 rounded">已完成</span>}
            {flowStatus === "已驳回" && <span className="text-xs text-[#ff4d4f] bg-[#fff1f0] px-2 py-1 rounded">已驳回</span>}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={() => onOpenChange(false)}>取消</Button>
            {(flowStatus === "草稿" || flowStatus === "已驳回") && (
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={handleSave}>保存</Button>
            )}
            {(flowStatus === "草稿" || flowStatus === "已驳回") && (
              <Button size="sm" className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
                onClick={() => { handleSave(); handleSubmitFlow() }}>
                {flowStatus === "已驳回" ? "重新提交" : "提交流程"}
              </Button>
            )}
            {flowStatus === "审核中" && (
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={handleSave}>保存</Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
