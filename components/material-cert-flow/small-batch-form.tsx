"use client"

import { useState, useEffect } from "react"
import { Plus, Trash2, Search } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { SmallBatchRecord } from "./small-batch-page"
import { FlowApprovalSection, CurrentNodeBadge, DEMO_APPROVAL_NODES, deriveFlowStatus, ApprovalNode } from "./flow-approval-section"
import type { FlowStatus } from "./flow-approval-section"
import { MaterialPickerDialog, type FlowMaterial } from "./material-picker-dialog"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData: SmallBatchRecord | null
  onSave: (data: Omit<SmallBatchRecord, "id" | "status">) => void
  onStatusChange?: (id: string, status: FlowStatus, nodes: ApprovalNode[]) => void
}

const today = new Date().toISOString().split("T")[0]
const genSerial = () => `TEST-${today.replace(/-/g, "")}-${String(Math.floor(Math.random() * 9000) + 1000)}`

// ── shared UI primitives ──────────────────────────────────────────

function SectionTitle({ label }: { label: string }) {
  return (
    <div className="text-xs font-semibold text-[#1677ff] border-l-2 border-[#1677ff] pl-2 mb-4">{label}</div>
  )
}

function Field({ label, required, children, span, span3 }: {
  label: string; required?: boolean; children: React.ReactNode; span?: boolean; span3?: boolean
}) {
  return (
    <div className={`grid grid-cols-[130px_1fr] items-start gap-x-3 gap-y-1 ${span3 ? "col-span-3" : span ? "col-span-2" : ""}`}>
      <label className="text-xs text-[#595959] text-right pt-2 leading-none shrink-0">
        {required && <span className="text-[#ff4d4f] mr-0.5">*</span>}{label}：
      </label>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function ReadonlyInput({ value, blue }: { value: string; blue?: boolean }) {
  return (
    <input readOnly value={value}
      className={`h-8 w-full border border-[#d9d9d9] rounded px-3 text-xs bg-[#f5f5f5] outline-none cursor-not-allowed ${blue ? "text-[#1677ff]" : "text-[#8c8c8c]"}`} />
  )
}

function TextInput({ value, onChange, placeholder, type = "text" }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string
}) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      className="h-8 w-full border border-[#d9d9d9] rounded px-3 text-xs outline-none focus:border-[#1677ff] transition-colors" />
  )
}

function Textarea({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3}
      className="w-full border border-[#d9d9d9] rounded px-3 py-2 text-xs outline-none focus:border-[#1677ff] transition-colors resize-none" />
  )
}

function SelectInput({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="h-8 w-full border border-[#d9d9d9] rounded px-3 text-xs outline-none focus:border-[#1677ff] bg-white transition-colors">
      <option value="">请选择</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function SearchPicker({ value, onChange, placeholder, readonly }: {
  value: string; onChange: (v: string) => void; placeholder?: string; readonly?: boolean
}) {
  if (readonly) return <ReadonlyInput value={value} />
  return (
    <div className="flex gap-1.5">
      <input value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder ?? "点击搜索按钮后手动查找选择"}
        className="h-8 flex-1 border border-[#d9d9d9] rounded px-3 text-xs outline-none focus:border-[#1677ff] transition-colors min-w-0" />
      <button type="button"
        className="h-8 px-3 text-xs border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0">
        搜索
      </button>
    </div>
  )
}

// ── 物料信息表格 ──────────────────────────────────────────────────

interface MaterialRow {
  id: string
  materialCode: string
  materialName: string
  spec: string
  cat1: string
  cat2: string
  cat3: string
  property: string
  pnLevel: string
  certStatus: string
  preferSelect: string
  stockQty: string
  stockUnit: string
  needPurchase: string
  purchaseQty: string
  needDate: string
  projectTotal: string
  currentLimit: string
  currentApplied: string
  needSpecial: string
  collectProject: string
  supplierName: string
  importReason: string[]
  importReasonDetail: string
  productDesc: string
  funcRequire: string
  hasSubstitute: string
  subCode: string
  subName: string
  subSpec: string
  subBrand: string
}

function emptyMaterial(): MaterialRow {
  return {
    id: String(Date.now() + Math.random()),
    materialCode: "", materialName: "", spec: "",
    cat1: "", cat2: "", cat3: "", property: "", pnLevel: "",
    certStatus: "", preferSelect: "", stockQty: "", stockUnit: "",
    needPurchase: "是（在该流程下达采购需求单）",
    purchaseQty: "", needDate: "", projectTotal: "", currentLimit: "", currentApplied: "",
    needSpecial: "", collectProject: "", supplierName: "",
    importReason: [], importReasonDetail: "", productDesc: "", funcRequire: "",
    hasSubstitute: "无", subCode: "", subName: "", subSpec: "", subBrand: "",
  }
}

const IMPORT_REASON_OPTIONS = ["降本增效", "破独供保供", "创新方案", "客户指定"]

const MAT_COLS: { key: string; label: string; width: number; required?: boolean }[] = [
  { key: "seq",                label: "序号",                  width: 52 },
  { key: "materialCode",       label: "物料编码",              width: 160, required: true },
  { key: "materialName",       label: "物料名称",              width: 140 },
  { key: "spec",               label: "规格型号",              width: 140 },
  { key: "cat1",               label: "一级分类",              width: 100 },
  { key: "cat2",               label: "二级分类",              width: 100 },
  { key: "cat3",               label: "三级分类",              width: 100 },
  { key: "property",           label: "物料属性",              width: 90 },
  { key: "pnLevel",            label: "PN认证等级",            width: 90 },
  { key: "certStatus",         label: "当前认证状态（新物料）", width: 140 },
  { key: "preferSelect",       label: "优选限选",              width: 90 },
  { key: "stockQty",           label: "库存数量",              width: 90 },
  { key: "stockUnit",          label: "库存单位",              width: 80 },
  { key: "needPurchase",       label: "是否需要下达采购需求单", width: 180 },
  { key: "purchaseQty",        label: "采购数量",              width: 100 },
  { key: "needDate",           label: "需求日期",              width: 120 },
  { key: "projectTotal",       label: "该项目累计采购金额",    width: 130 },
  { key: "currentLimit",       label: "当前【物料申请上限】",  width: 130 },
  { key: "currentApplied",     label: "当前【累计申请数量】",  width: 130 },
  { key: "needSpecial",        label: "是/否需要申请特批",     width: 120 },
  { key: "collectProject",     label: "归集项目",              width: 130 },
  { key: "supplierName",       label: "供应商名称",            width: 160 },
  { key: "importReason",       label: "导入原因",              width: 180 },
  { key: "importReasonDetail", label: "导入原因详细说明",      width: 160 },
  { key: "productDesc",        label: "产品说明及使用场景与环境", width: 180 },
  { key: "funcRequire",        label: "功能/性能要求",         width: 140 },
  { key: "hasSubstitute",      label: "替代料关系",            width: 90 },
  { key: "subCode",            label: "可替代编码",            width: 140 },
  { key: "subName",            label: "可替代料名称",          width: 120 },
  { key: "subSpec",            label: "可替代料规格型号",      width: 130 },
  { key: "subBrand",           label: "可替代料品牌",          width: 110 },
  { key: "action",             label: "操作",                  width: 60 },
]

function TdReadonly({ value }: { value: string }) {
  return (
    <input readOnly value={value} title={value}
      className="h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs bg-[#f5f5f5] text-[#8c8c8c] outline-none cursor-not-allowed truncate" />
  )
}

function TdText({ value, onChange, placeholder, type = "text" }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string
}) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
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

function TdSearch({ value, onChange, placeholder, readonly }: {
  value: string; onChange: (v: string) => void; placeholder?: string; readonly?: boolean
}) {
  if (readonly) return <TdReadonly value={value} />
  return (
    <div className="flex gap-1 w-full">
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder ?? "搜索选择"}
        className="h-7 flex-1 border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors min-w-0" />
      <button type="button"
        className="h-7 px-1.5 text-[10px] border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0 whitespace-nowrap">
        搜
      </button>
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

function MaterialTable({ materials, onChange, onAdd, onDelete }: {
  materials: MaterialRow[]
  onChange: (idx: number, r: MaterialRow) => void
  onAdd: () => void
  onDelete: (idx: number) => void
}) {
  const totalWidth = MAT_COLS.reduce((s, c) => s + c.width, 0)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerTarget, setPickerTarget] = useState<number | null>(null)

  const set = (idx: number, k: keyof MaterialRow) => (v: string) =>
    onChange(idx, { ...materials[idx], [k]: v })
  const toggleReason = (idx: number, r: string) => {
    const row = materials[idx]
    const next = row.importReason.includes(r)
      ? row.importReason.filter(x => x !== r)
      : [...row.importReason, r]
    onChange(idx, { ...row, importReason: next })
  }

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
      stockQty: m.stockQty,
      stockUnit: m.stockUnit,
      currentLimit: m.currentLimit,
      currentApplied: m.currentApplied,
      needSpecial: m.needSpecial,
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
                <td style={{ width: 100 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.cat1} /></td>
                <td style={{ width: 100 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.cat2} /></td>
                <td style={{ width: 100 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.cat3} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.property} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.pnLevel} /></td>
                <td style={{ width: 140 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.certStatus} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.preferSelect} /></td>
                <td style={{ width: 90 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.stockQty} /></td>
                <td style={{ width: 80 }}  className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.stockUnit} /></td>
                <td style={{ width: 180 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSelect value={row.needPurchase} onChange={set(idx, "needPurchase")}
                    options={["是（在该流程下达采购需求单）", "否"]} />
                </td>
                <td style={{ width: 100 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdText value={row.purchaseQty} onChange={set(idx, "purchaseQty")} placeholder="整数" type="number" />
                </td>
                <td style={{ width: 120 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdText value={row.needDate} onChange={set(idx, "needDate")} type="date" />
                </td>
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdText value={row.projectTotal} onChange={set(idx, "projectTotal")} placeholder="小数点后两位" />
                </td>
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.currentLimit} /></td>
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.currentApplied} /></td>
                <td style={{ width: 120 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.needSpecial} /></td>
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSearch value={row.collectProject} onChange={set(idx, "collectProject")} placeholder="项目编码" />
                </td>
                <td style={{ width: 160 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSearch value={row.supplierName} onChange={set(idx, "supplierName")} />
                </td>
                <td style={{ width: 180 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <div className="flex flex-col gap-1">
                    {IMPORT_REASON_OPTIONS.map(r => (
                      <label key={r} className="flex items-center gap-1 cursor-pointer whitespace-nowrap">
                        <input type="checkbox" checked={row.importReason.includes(r)}
                          onChange={() => toggleReason(idx, r)}
                          className="w-3 h-3 accent-[#1677ff] shrink-0" />
                        <span className="text-[11px]">{r}</span>
                      </label>
                    ))}
                  </div>
                </td>
                <td style={{ width: 160 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdText value={row.importReasonDetail} onChange={set(idx, "importReasonDetail")} />
                </td>
                <td style={{ width: 180 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdText value={row.productDesc} onChange={set(idx, "productDesc")} />
                </td>
                <td style={{ width: 140 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdText value={row.funcRequire} onChange={set(idx, "funcRequire")} />
                </td>
                <td style={{ width: 90 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSelect value={row.hasSubstitute} onChange={set(idx, "hasSubstitute")} options={["有", "无"]} />
                </td>
                <td style={{ width: 140 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                  <TdSearch value={row.subCode} onChange={set(idx, "subCode")}
                    readonly={row.hasSubstitute !== "有"} />
                </td>
                <td style={{ width: 120 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.subName} /></td>
                <td style={{ width: 130 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.subSpec} /></td>
                <td style={{ width: 110 }} className="px-1.5 py-1.5 border-r border-[#f0f0f0]"><TdReadonly value={row.subBrand} /></td>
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

// ── 主表单 ──────────────────────────────────────────────────────

export function SmallBatchFormDialog({ open, onOpenChange, initialData, onSave, onStatusChange }: Props) {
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
    serialNo: genSerial(),
    reviewLimit: "2H",
    title: "",
    urgency: "正常",
    applicant: "王星星",
    applyDate: today,
    empNo: "10001402",
    position: "数字化运维工程师",
    company: "拉普拉斯集团",
    department: "集团数智化云维部",
    sourceFlowName: "",
    sourceFlowNo: "",
    submitDept: "研发部门",
    legalEntity: "光伏事业部",
  })
  const [materials, setMaterials] = useState<MaterialRow[]>([emptyMaterial()])
  const [biz, setBiz] = useState({
    rdEngineer: "",
    purchaseEngineer: "",
    mcEngineer: "",
    purchaseReason: "",
    deliveryAddress: "",
    contactPerson: "",
    contactPhone: "",
    relatedFlow: "",      // 相关流程（已结案）—— 与样品导入的区别字段
    attachment: "",
  })
  const [signComment, setSignComment] = useState("")

  useEffect(() => {
    if (!open) return
    if (initialData) {
      setForm({
        serialNo: initialData.serialNo,
        reviewLimit: "2H",
        title: initialData.title,
        urgency: "正常",
        applicant: initialData.applicant,
        applyDate: initialData.applyDate,
        empNo: "10001402",
        position: "数字化运维工程师",
        company: initialData.company,
        department: "集团数智化云维部",
        sourceFlowName: "",
        sourceFlowNo: "",
        submitDept: "研发部门",
        legalEntity: "光伏事业部",
      })
      setBiz({
        rdEngineer: initialData.rdEngineer,
        purchaseEngineer: initialData.purchaseEngineer,
        mcEngineer: initialData.mcEngineer,
        purchaseReason: initialData.purchaseReason,
        deliveryAddress: initialData.deliveryAddress,
        contactPerson: initialData.contactPerson,
        contactPhone: "",
        relatedFlow: "",
        attachment: "",
      })
      setApprovalNodes((initialData as any).approvalNodes ?? DEMO_APPROVAL_NODES)
      setFlowStatus(initialData.status ?? "草稿")
      // 从来源记录恢复物料，若无则提供一个空行
      setMaterials(
        (initialData as any).materials?.length
          ? (initialData as any).materials
          : [emptyMaterial()]
      )
      setSignComment("")
    } else {
      setForm({
        serialNo: genSerial(),
        reviewLimit: "2H",
        title: "",
        urgency: "正常",
        applicant: "王星星",
        applyDate: today,
        empNo: "10001402",
        position: "数字化运维工程师",
        company: "拉普拉斯集团",
        department: "集团数智化云维部",
        sourceFlowName: "",
        sourceFlowNo: "",
        submitDept: "研发部门",
        legalEntity: "光伏事业部",
      })
      setBiz({ rdEngineer: "", purchaseEngineer: "", mcEngineer: "", purchaseReason: "", deliveryAddress: "", contactPerson: "", contactPhone: "", relatedFlow: "", attachment: "" })
      setMaterials([emptyMaterial()])
      setSignComment("")
    }
  }, [open, initialData])

  const setF = (k: keyof typeof form) => (v: string) => setForm(p => ({ ...p, [k]: v }))
  const setB = (k: keyof typeof biz) => (v: string) => setBiz(p => ({ ...p, [k]: v }))

  const updateMaterial = (idx: number, r: MaterialRow) =>
    setMaterials(prev => prev.map((m, i) => i === idx ? r : m))
  const addMaterial = () => setMaterials(prev => [...prev, emptyMaterial()])
  const deleteMaterial = (idx: number) =>
    setMaterials(prev => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)

  const autoTitle = form.title || `02_新物料导入小批测试申请单-${form.applicant}-${form.applyDate}`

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
              {initialData ? "查看小批导入流程申请单" : "新建小批导入流程申请单"}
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
                  <SelectInput value={form.urgency} onChange={setF("urgency")}
                    options={["正常", "重要", "紧急", "要命"]} />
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
                <Field label="来源流程名称">
                  <SearchPicker value={form.sourceFlowName} onChange={setF("sourceFlowName")} />
                </Field>
                <Field label="来源流程单号">
                  <TextInput value={form.sourceFlowNo} onChange={setF("sourceFlowNo")} placeholder="文本框，用户手工输入" />
                </Field>
                <Field label="申请提出部门" required>
                  <SelectInput value={form.submitDept} onChange={setF("submitDept")}
                    options={["研发部门", "采购部门"]} />
                </Field>
                <Field label="法人实体">
                  <ReadonlyInput value={form.legalEntity} blue />
                </Field>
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
              <div className="grid grid-cols-3 gap-x-8 gap-y-3">
                <Field label="采购原因">
                  <TextInput value={biz.purchaseReason} onChange={setB("purchaseReason")} placeholder="文本框，用户手工输入" />
                </Field>
                <Field label="交货地址">
                  <SearchPicker value={biz.deliveryAddress} onChange={setB("deliveryAddress")} />
                </Field>
                <Field label="收货联系人">
                  <SearchPicker value={biz.contactPerson} onChange={setB("contactPerson")} />
                </Field>
                <Field label="联系人电话">
                  <TextInput value={biz.contactPhone} onChange={setB("contactPhone")} placeholder="文本框，用户手工输入" />
                </Field>
                <Field label="对接的研发工程师" required>
                  <SearchPicker value={biz.rdEngineer} onChange={setB("rdEngineer")} placeholder="必填项，点击搜索按钮后手动查找选择" />
                </Field>
                <Field label="对接采购工程师" required>
                  <SearchPicker value={biz.purchaseEngineer} onChange={setB("purchaseEngineer")} placeholder="必填项，点击搜索按钮后手动查找选择" />
                </Field>
                <Field label="对接MC工程师">
                  <SearchPicker value={biz.mcEngineer} onChange={setB("mcEngineer")} />
                </Field>
                <Field label="相关流程（已结案）">
                  <SearchPicker value={biz.relatedFlow} onChange={setB("relatedFlow")} />
                </Field>
                <Field label="相关附件" span3>
                  <div className="flex items-center gap-2">
                    <button type="button"
                      className="h-8 px-4 text-xs border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors">
                      点击上传附件
                    </button>
                    <span className="text-xs text-[#8c8c8c]">点击后提示用户选择本地文件上传，最大 300M / 个</span>
                  </div>
                </Field>
              </div>
            </div>

            {/* ── 签字意见 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="签字意见" />
              <Textarea value={signComment} onChange={setSignComment}
                placeholder="富文本框，用户手动输入，除文字外，支持添加表格、图片、附件、流程信息、位置信息等，支持选择" />
            </div>

            {/* 底部占位，避免最后一块被底部栏遮挡 */}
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
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs"
                onClick={() => onSave({
                  serialNo: form.serialNo,
                  title: autoTitle,
                  applicant: form.applicant,
                  applyDate: form.applyDate,
                  company: form.company,
                  rdEngineer: biz.rdEngineer,
                  purchaseEngineer: biz.purchaseEngineer,
                  mcEngineer: biz.mcEngineer,
                  purchaseReason: biz.purchaseReason,
                  deliveryAddress: biz.deliveryAddress,
                  contactPerson: biz.contactPerson,
                  materials,
                })}>保存</Button>
            )}
            {(flowStatus === "草稿" || flowStatus === "已驳回") && (
              <Button size="sm" className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
                onClick={() => {
                  onSave({
                    serialNo: form.serialNo,
                    title: autoTitle,
                    applicant: form.applicant,
                    applyDate: form.applyDate,
                    company: form.company,
                    rdEngineer: biz.rdEngineer,
                    purchaseEngineer: biz.purchaseEngineer,
                    mcEngineer: biz.mcEngineer,
                    purchaseReason: biz.purchaseReason,
                    deliveryAddress: biz.deliveryAddress,
                    contactPerson: biz.contactPerson,
                    materials,
                  })
                  handleSubmitFlow()
                }}>
                {flowStatus === "已驳回" ? "重新提交" : "提交流程"}
              </Button>
            )}
            {flowStatus === "审核中" && (
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs"
                onClick={() => onSave({
                  serialNo: form.serialNo,
                  title: autoTitle,
                  applicant: form.applicant,
                  applyDate: form.applyDate,
                  company: form.company,
                  rdEngineer: biz.rdEngineer,
                  purchaseEngineer: biz.purchaseEngineer,
                  mcEngineer: biz.mcEngineer,
                  purchaseReason: biz.purchaseReason,
                  deliveryAddress: biz.deliveryAddress,
                  contactPerson: biz.contactPerson,
                  materials,
                })}>保存</Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
