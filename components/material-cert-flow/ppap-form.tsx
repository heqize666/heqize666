"use client"

import { useState, useEffect } from "react"
import { Plus, Trash2, Search } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { PPAPRecord } from "./ppap-page"
import { FlowApprovalSection, CurrentNodeBadge, DEMO_APPROVAL_NODES, deriveFlowStatus, ApprovalNode } from "./flow-approval-section"
import type { FlowStatus } from "./flow-approval-section"
import { MaterialPickerDialog, type FlowMaterial } from "./material-picker-dialog"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData: PPAPRecord | null
  onSave: (data: Omit<PPAPRecord, "id" | "status">) => void
  onStatusChange?: (id: string, status: FlowStatus, nodes: ApprovalNode[]) => void
}

const today = new Date().toISOString().split("T")[0]

// ── 通用子组件 ──────────────────────────────────────────────────────────────

function SectionTitle({ label }: { label: string }) {
  return <div className="text-xs font-semibold text-[#1677ff] border-l-[3px] border-[#1677ff] pl-2 mb-4">{label}</div>
}

function Field({ label, required, children, span3, span2 }: {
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

function ReadonlyInput({ value, blue }: { value: string; blue?: boolean }) {
  return (
    <input readOnly value={value}
      className={`h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs bg-[#f5f5f5] outline-none cursor-not-allowed ${blue ? "text-[#1677ff]" : "text-[#595959]"}`} />
  )
}

function TextInput({ value, onChange, placeholder, multiline, type }: {
  value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; type?: string
}) {
  if (multiline) {
    return <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      rows={3}
      className="w-full border border-[#d9d9d9] rounded px-2 py-1.5 text-xs outline-none focus:border-[#1677ff] transition-colors resize-none" />
  }
  return <input type={type ?? "text"} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
    className="h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors" />
}

function SearchPicker({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="flex gap-1">
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder ?? "点击搜索按钮后手动查找选择"}
        className="h-7 flex-1 border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors min-w-0" />
      <button type="button" className="h-7 px-2 text-xs border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors flex-shrink-0">搜索</button>
    </div>
  )
}

function SelectInput({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="h-7 w-full border border-[#d9d9d9] rounded px-2 text-xs outline-none focus:border-[#1677ff] transition-colors bg-white">
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

function UploadBtn({ label }: { label?: string }) {
  return (
    <button type="button" className="h-7 px-3 text-xs border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors">
      {label ?? "点击上传"}
    </button>
  )
}

// ── 表头单元格 ──────────────────────────────────────────────────────────────
function TH({ children, w }: { children: React.ReactNode; w?: number }) {
  return (
    <th className="border border-[#d9d9d9] bg-[#fafafa] px-2 py-1.5 text-xs font-medium text-[#262626] whitespace-nowrap text-center flex-shrink-0"
      style={w ? { width: w, minWidth: w } : { minWidth: 80 }}>
      {children}
    </th>
  )
}
function TD({ children, w, center }: { children: React.ReactNode; w?: number; center?: boolean }) {
  return (
    <td className={`border border-[#d9d9d9] px-1 py-1 text-xs align-top flex-shrink-0 ${center ? "text-center" : ""}`}
      style={w ? { width: w, minWidth: w } : { minWidth: 80 }}>
      {children}
    </td>
  )
}
function CellInput({ value, onChange, readonly, placeholder }: { value: string; onChange?: (v: string) => void; readonly?: boolean; placeholder?: string }) {
  return <input value={value} readOnly={readonly} onChange={e => onChange?.(e.target.value)} placeholder={placeholder}
    className={`h-6 w-full px-1 text-xs border-0 outline-none bg-transparent ${readonly ? "text-[#8c8c8c] cursor-not-allowed" : ""}`} />
}
function CellSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="h-6 w-full text-xs border-0 outline-none bg-transparent">
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

// ── PPAP 资料明细固定项 ─────────────────────────────────────────────────────
const PPAP_ITEMS = [
  "1.设计记录-产品需求说明书",
  "2.工程更改（需要时）",
  "3.顾客工程批准，如果被要求",
  "4.DFMEA",
  "5.过程流程图",
  "6.PFMEA",
  "7.控制计划（CP）QCP",
  "8.测量系统分析研究",
  "9.全尺寸检测报告",
  "10.OQC出货检验标准/报告",
  "11.可靠性实验标准/报告",
  "12.材料性能实验报告",
  "13.初始过程研究",
  "14.合格实验室文件",
  "15.外观件批准报告，如果适用",
  "16.标准件认可报告（标准件样品承诺书）",
  "17.主要工装设备清单",
  "18.特殊特性清单",
  "19.零件提交保证书PSW/质量声明",
  "20.散装材料���查表",
]

// ── 类型定义 ────────────────────────────────────────────────────────────────
interface RawMaterial {
  id: string
  materialCode: string
  materialName: string
  specModel: string
  cat1: string; cat2: string; cat3: string
  property: string
  category: string
  pnLevel: string
  certStatus: string
  preferred: string
}

interface PPAPMaterial {
  id: string
  materialCode: string
  materialName: string
  specModel: string
  cat1: string; cat2: string; cat3: string
  property: string
  pnLevel: string
  certStatus: string
  preferred: string
  stockQty: string
  stockUnit: string
  needPO: string
  purchaseQty: string
  needDate: string
  accPurchaseAmt: string
  applyLimit: string
  accApplyQty: string
  needSpecial: string
  project: string
  importReason: string[]
  importReasonDetail: string
  importValue: string
  supplierName: string
  supplierType: string
  supplierStatus: string
  mfgStatus: string
  mfgQualFile: string
  mfgSurvey: string
  mfgOnsite: string
  mfgSpec: string
  mfgReliability: string
  mfgFactory: string
  finalCertStatus: string
}

interface AdditionalItem {
  id: string
  handling: string
  materialCodeText: string
  testQty: string
  project: string
  needDate: string
  certStatus: string
  materialCode: string
}

const defaultRaw = (): RawMaterial => ({
  id: Date.now().toString(),
  materialCode: "", materialName: "", specModel: "",
  cat1: "", cat2: "", cat3: "", property: "", category: "",
  pnLevel: "", certStatus: "", preferred: "",
})

const defaultPPAPMat = (): PPAPMaterial => ({
  id: Date.now().toString(),
  materialCode: "", materialName: "", specModel: "",
  cat1: "", cat2: "", cat3: "", property: "", pnLevel: "",
  certStatus: "", preferred: "", stockQty: "", stockUnit: "",
  needPO: "是（在该流程下达采购需求生成PO）", purchaseQty: "", needDate: today,
  accPurchaseAmt: "", applyLimit: "", accApplyQty: "",
  needSpecial: "", project: "", importReason: [], importReasonDetail: "",
  importValue: "", supplierName: "", supplierType: "", supplierStatus: "",
  mfgStatus: "", mfgQualFile: "", mfgSurvey: "", mfgOnsite: "",
  mfgSpec: "", mfgReliability: "", mfgFactory: "", finalCertStatus: "",
})

const defaultAdditional = (): AdditionalItem => ({
  id: Date.now().toString(),
  handling: "自制", materialCodeText: "", testQty: "",
  project: "", needDate: today, certStatus: "", materialCode: "",
})

// ── 主组件 ──────────────────────────────────────────────────────────────────
export function PPAPFormDialog({ open, onOpenChange, initialData, onSave, onStatusChange }: Props) {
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
    serialNo: `TEST-${today.replace(/-/g, "")}-0020`,
    reviewLimit: "2H",
    title: "",
    urgency: "正常",
    applicant: "王星星",
    applyDate: today,
    empNo: "10001402",
    position: "数字化运维工程师",
    company: "拉普拉斯集团",
    department: "集团数智化/运维部",
    sourceFlowName: "",
    sourceFlowNo: "",
    submitDept: "研发部门",
    legalEntity: "光伏事业部",
  })

  const [biz, setBiz] = useState({
    ppapReason: "",
    rdEngineer: "李四",
    purchaseEngineer: "王五",
    sqeEngineer: "王五",
    mcEngineer: "赵六",
    relatedImportFlows: [] as string[],
    attachment: "",
    purchaseReason: "",
    deliveryAddress: "",
    contactPerson: "",
    contactPhone: "",
  })

  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([defaultRaw()])
  const [ppapMaterials, setPpapMaterials] = useState<PPAPMaterial[]>([defaultPPAPMat()])
  const [additionalItems, setAdditionalItems] = useState<AdditionalItem[]>([defaultAdditional()])
  const [ppapFiles, setPpapFiles] = useState<Record<string, string>>({})
  const [signComment, setSignComment] = useState("")

  useEffect(() => {
    if (initialData) {
      setForm(prev => ({
        ...prev,
        serialNo: initialData.serialNo,
        title: initialData.title,
        applicant: initialData.applicant,
        applyDate: initialData.applyDate,
        company: initialData.company,
      }))
      setBiz(prev => ({
        ...prev,
        purchaseReason: initialData.purchaseReason,
        deliveryAddress: initialData.deliveryAddress,
        contactPerson: initialData.contactPerson,
      }))
      setApprovalNodes((initialData as any).approvalNodes ?? DEMO_APPROVAL_NODES)
      setFlowStatus(initialData.status ?? "草稿")
    }
  }, [initialData])

  const setF = (key: keyof typeof form) => (val: string) => setForm(prev => ({ ...prev, [key]: val }))
  const setB = (key: keyof typeof biz) => (val: string) => setBiz(prev => ({ ...prev, [key]: val }))

  const autoTitle = form.title || `02_新物料导入PPAP测试申请单-${form.applicant}-${form.applyDate}`

  // 原物料表格
  const updateRaw = (id: string, key: keyof RawMaterial, val: string) =>
    setRawMaterials(prev => prev.map(r => r.id === id ? { ...r, [key]: val } : r))
  const addRaw = () => setRawMaterials(prev => [...prev, defaultRaw()])
  const delRaw = (id: string) => setRawMaterials(prev => prev.filter(r => r.id !== id))

  // PPAP物料表格
  const updatePpap = (id: string, key: keyof PPAPMaterial, val: string) =>
    setPpapMaterials(prev => prev.map(r => r.id === id ? { ...r, [key]: val } : r))
  const addPpap = () => setPpapMaterials(prev => [...prev, defaultPPAPMat()])
  const delPpap = (id: string) => setPpapMaterials(prev => prev.filter(r => r.id !== id))

  // 附加信息表格
  const updateAdd = (id: string, key: keyof AdditionalItem, val: string) =>
    setAdditionalItems(prev => prev.map(r => r.id === id ? { ...r, [key]: val } : r))
  const addAdd = () => setAdditionalItems(prev => [...prev, defaultAdditional()])
  const delAdd = (id: string) => setAdditionalItems(prev => prev.filter(r => r.id !== id))

  const handleSave = () => {
    onSave({
      serialNo: form.serialNo, title: autoTitle,
      applicant: form.applicant, applyDate: form.applyDate,
      company: form.company, purchaseReason: biz.purchaseReason,
      deliveryAddress: biz.deliveryAddress, contactPerson: biz.contactPerson,
    })
  }

  // ── 物料选择弹窗 ─────────────────────────────────────────────────
  type PickerTarget =
    | { table: "raw"; id: string }
    | { table: "ppap"; id: string }
    | { table: "add"; id: string }

  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null)

  const openPicker = (target: PickerTarget) => {
    setPickerTarget(target)
    setPickerOpen(true)
  }

  const handlePickerConfirm = (items: FlowMaterial[]) => {
    const m = items[0]
    if (!m || !pickerTarget) return
    if (pickerTarget.table === "raw") {
      setRawMaterials(prev => prev.map(r =>
        r.id === pickerTarget.id
          ? { ...r, materialCode: m.code, materialName: m.name, specModel: m.spec, cat1: m.cat1, cat2: m.cat2, cat3: m.cat3, property: m.property, category: m.category, pnLevel: m.pnLevel, certStatus: m.certStatus, preferred: m.preferSelect }
          : r
      ))
    } else if (pickerTarget.table === "ppap") {
      setPpapMaterials(prev => prev.map(r =>
        r.id === pickerTarget.id
          ? { ...r, materialCode: m.code, materialName: m.name, specModel: m.spec, cat1: m.cat1, cat2: m.cat2, cat3: m.cat3, property: m.property, pnLevel: m.pnLevel, certStatus: m.certStatus, preferred: m.preferSelect, stockQty: m.stockQty, stockUnit: m.stockUnit, applyLimit: m.currentLimit, accApplyQty: m.currentApplied, needSpecial: m.needSpecial }
          : r
      ))
    } else if (pickerTarget.table === "add") {
      setAdditionalItems(prev => prev.map(r =>
        r.id === pickerTarget.id ? { ...r, materialCode: m.code } : r
      ))
    }
    setPickerTarget(null)
  }

  return (
    <>
      <MaterialPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onConfirm={handlePickerConfirm} />
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0 !rounded-none"
        style={{ width: "100vw", height: "100vh", maxWidth: "100vw", maxHeight: "100vh" }}
      >
        <DialogHeader className="px-6 py-3 border-b border-[#e8e8e8] flex-shrink-0 bg-white">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-sm font-semibold text-[#262626]">
              {initialData ? "查看PPAP申请单" : "新建PPAP申请单"}
            </DialogTitle>
            {initialData && flowStatus === "审核中" && (
              <CurrentNodeBadge nodeName={approvalNodes.find(n => n.approvers.some(a => a.status === "processing"))?.nodeName ?? "审核中"} />
            )}
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
          <div className="max-w-[1800px] mx-auto px-6 py-5 space-y-5">

            {/* 流程审批进度 */}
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
                <Field label="标题" span3><ReadonlyInput value={autoTitle} /></Field>
                <Field label="申���人"><ReadonlyInput value={form.applicant} /></Field>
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
                  <SelectInput value={form.submitDept} onChange={setF("submitDept")} options={["研发部门", "采购部门"]} />
                </Field>
                <Field label="法人实体"><ReadonlyInput value={form.legalEntity} blue /></Field>
              </div>
            </div>

            {/* ── 业务信息 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="业务信息" />
              <div className="space-y-3">
                {/* PPAP申请原因说明 */}
                <div className="grid grid-cols-[150px_1fr] items-start gap-x-3">
                  <label className="text-xs text-[#595959] text-right pt-2 leading-none whitespace-nowrap">
                    <span className="text-[#ff4d4f] mr-0.5">*</span>PPAP申请原因说明：
                  </label>
                  <TextInput value={biz.ppapReason} onChange={setB("ppapReason")}
                    placeholder="必填，文本框，用户手工输入" multiline />
                </div>

                {/* 4个对接工程师 */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      <span className="text-[#ff4d4f] mr-0.5">*</span>对接的研发工程师：
                    </label>
                    <SearchPicker value={biz.rdEngineer} onChange={setB("rdEngineer")} placeholder="必填项，点击搜索按钮后手动查找选择" />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      <span className="text-[#ff4d4f] mr-0.5">*</span>对接采购工程师：
                    </label>
                    <SearchPicker value={biz.purchaseEngineer} onChange={setB("purchaseEngineer")} placeholder="必填项，点击搜索按钮后手动查找选择" />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      <span className="text-[#ff4d4f] mr-0.5">*</span>对接SQE工程师：
                    </label>
                    <SearchPicker value={biz.sqeEngineer} onChange={setB("sqeEngineer")} placeholder="必填项，点击搜索按钮后手动查找选择" />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">
                      对接MC工程师：
                    </label>
                    <SearchPicker value={biz.mcEngineer} onChange={setB("mcEngineer")} placeholder="点击搜索按钮后手动查找选择" />
                  </div>
                </div>

                {/* 原物料导入流程（多选） + 相关附件 */}
                <div className="grid grid-cols-2 gap-x-8">
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">原物料导入流程（多选）：</label>
                    <SearchPicker value={biz.relatedImportFlows.join("，")}
                      onChange={v => setBiz(prev => ({ ...prev, relatedImportFlows: v ? [v] : [] }))}
                      placeholder="点击搜索按钮后手动查找选择（多选）" />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">相关附件：</label>
                    <div className="flex items-center gap-2">
                      <UploadBtn label="点击上传附件" />
                      <span className="text-xs text-[#8c8c8c]">点击后提示用户选择本地文件上传，最大 30M / 个</span>
                    </div>
                  </div>
                </div>

                {/* 采购原因 + 交货地址 + 收货联系人 + 联系人电话 */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-3">
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">采购原因：</label>
                    <TextInput value={biz.purchaseReason} onChange={setB("purchaseReason")} placeholder="文本框，用户手工输入" />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">交货地址：</label>
                    <SearchPicker value={biz.deliveryAddress} onChange={setB("deliveryAddress")} />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">收货联系人：</label>
                    <SearchPicker value={biz.contactPerson} onChange={setB("contactPerson")} />
                  </div>
                  <div className="grid grid-cols-[150px_1fr] items-center gap-x-3">
                    <label className="text-xs text-[#595959] text-right leading-none whitespace-nowrap">联系人电话：</label>
                    <TextInput value={biz.contactPhone} onChange={setB("contactPhone")} placeholder="文本框，用户手工输入" />
                  </div>
                </div>
              </div>
            </div>

            {/* ── 原物料信息（表格） ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="原物料信息（横向显示，允许添加多条记录）" />
              <div className="overflow-x-auto">
                <table className="border-collapse text-xs w-full" style={{ minWidth: 1100 }}>
                  <thead>
                    <tr>
                      <TH w={40}>序号</TH>
                      <TH w={140}>*物料编码</TH>
                      <TH w={130}>物料名称</TH>
                      <TH w={130}>规格型号</TH>
                      <TH w={80}>一级分类</TH>
                      <TH w={80}>二级分类</TH>
                      <TH w={80}>三级分类</TH>
                      <TH w={80}>物料属性</TH>
                      <TH w={70}>分类</TH>
                      <TH w={90}>PN认证等级</TH>
                      <TH w={130}>当前认证状态（原物料）</TH>
                      <TH w={80}>优选限选</TH>
                      <TH w={60}>操作</TH>
                    </tr>
                  </thead>
                  <tbody>
                    {rawMaterials.map((r, idx) => (
                      <tr key={r.id} className="hover:bg-[#fafafa]">
                        <TD w={40} center>{idx + 1}</TD>
                        <TD w={140}>
                          <div className="flex gap-1">
                            <input
                              readOnly value={r.materialCode} placeholder="点击选择物料"
                              className="h-6 flex-1 border border-[#d9d9d9] rounded px-1.5 text-xs bg-white cursor-pointer min-w-0 text-[#1677ff]"
                              onClick={() => openPicker({ table: "raw", id: r.id })}
                            />
                            <button
                              type="button"
                              onClick={() => openPicker({ table: "raw", id: r.id })}
                              className="h-6 px-1 border border-[#1677ff] text-[#1677ff] rounded hover:bg-[#e6f4ff] transition-colors shrink-0"
                              title="选择物料"
                            >
                              <Search size={10} />
                            </button>
                          </div>
                        </TD>
                        <TD w={130}><CellInput value={r.materialName} readonly /></TD>
                        <TD w={130}><CellInput value={r.specModel} readonly /></TD>
                        <TD w={80}><CellInput value={r.cat1} readonly /></TD>
                        <TD w={80}><CellInput value={r.cat2} readonly /></TD>
                        <TD w={80}><CellInput value={r.cat3} readonly /></TD>
                        <TD w={80}><CellInput value={r.property} readonly /></TD>
                        <TD w={70}><CellInput value={r.category} readonly /></TD>
                        <TD w={90}><CellInput value={r.pnLevel} readonly /></TD>
                        <TD w={130}><CellInput value={r.certStatus} readonly /></TD>
                        <TD w={80}><CellInput value={r.preferred} readonly /></TD>
                        <TD w={60} center>
                          <button onClick={() => delRaw(r.id)} className="text-[#ff4d4f] hover:text-[#cf1322]">
                            <Trash2 size={12} />
                          </button>
                        </TD>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button onClick={addRaw}
                className="mt-3 flex items-center gap-1 text-xs text-[#1677ff] hover:text-[#0958d9] transition-colors">
                <Plus size={13} />添加物料
              </button>
            </div>

            {/* ── 申请PPAP的物料信息（表格） ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="申请PPAP的物料信息（横向显示，允许添加多条记录）" />
              <div className="overflow-x-auto">
                <table className="border-collapse text-xs" style={{ minWidth: 3000 }}>
                  <thead>
                    <tr>
                      <TH w={40}>序号</TH>
                      <TH w={140}>*物料编码</TH>
                      <TH w={130}>物料名称</TH>
                      <TH w={130}>规格型号</TH>
                      <TH w={80}>一级分类</TH>
                      <TH w={80}>二级分类</TH>
                      <TH w={80}>三级分类</TH>
                      <TH w={80}>物料属性</TH>
                      <TH w={90}>PN认证等级</TH>
                      <TH w={120}>当前认证状态（新物料）</TH>
                      <TH w={80}>优选限选</TH>
                      <TH w={70}>库存数量</TH>
                      <TH w={70}>库存单位</TH>
                      <TH w={160}>是否需要下达采购需求单</TH>
                      <TH w={100}>采购数量</TH>
                      <TH w={100}>需求日期</TH>
                      <TH w={130}>该项目累计采购金额</TH>
                      <TH w={120}>当前【物料申请上限】</TH>
                      <TH w={120}>当前【累计申请数量】</TH>
                      <TH w={110}>是/否需要申请特批</TH>
                      <TH w={100}>归集项目</TH>
                      <TH w={140}>导入原因（多选）</TH>
                      <TH w={150}>导入原因详细说明</TH>
                      <TH w={130}>导入价值（降本比例）%</TH>
                      <TH w={160}>供应商名称</TH>
                      <TH w={90}>供应商类型</TH>
                      <TH w={90}>供应商状态</TH>
                      <TH w={90}>生产商状态</TH>
                      <TH w={100}>生产商资质证明</TH>
                      <TH w={90}>生产商调查表</TH>
                      <TH w={110}>生产商现场审核报告</TH>
                      <TH w={120}>生产商产品规格书/图纸</TH>
                      <TH w={120}>生产商可靠性检验标准</TH>
                      <TH w={120}>生产商出厂检验标准</TH>
                      <TH w={90}>认证状态</TH>
                      <TH w={60}>操作</TH>
                    </tr>
                  </thead>
                  <tbody>
                    {ppapMaterials.map((r, idx) => (
                      <tr key={r.id} className="hover:bg-[#fafafa]">
                        <TD w={40} center>{idx + 1}</TD>
                        <TD w={140}>
                          <div className="flex gap-1">
                            <input
                              readOnly value={r.materialCode} placeholder="点击选择物料"
                              className="h-6 flex-1 border border-[#d9d9d9] rounded px-1.5 text-xs bg-white cursor-pointer min-w-0 text-[#1677ff]"
                              onClick={() => openPicker({ table: "ppap", id: r.id })}
                            />
                            <button
                              type="button"
                              onClick={() => openPicker({ table: "ppap", id: r.id })}
                              className="h-6 px-1 border border-[#1677ff] text-[#1677ff] rounded hover:bg-[#e6f4ff] transition-colors shrink-0"
                              title="选择物料"
                            >
                              <Search size={10} />
                            </button>
                          </div>
                        </TD>
                        <TD w={130}><CellInput value={r.materialName} readonly /></TD>
                        <TD w={130}><CellInput value={r.specModel} readonly /></TD>
                        <TD w={80}><CellInput value={r.cat1} readonly /></TD>
                        <TD w={80}><CellInput value={r.cat2} readonly /></TD>
                        <TD w={80}><CellInput value={r.cat3} readonly /></TD>
                        <TD w={80}><CellInput value={r.property} readonly /></TD>
                        <TD w={90}><CellInput value={r.pnLevel} readonly /></TD>
                        <TD w={120}><CellInput value={r.certStatus} readonly /></TD>
                        <TD w={80}><CellInput value={r.preferred} readonly /></TD>
                        <TD w={70}><CellInput value={r.stockQty} readonly /></TD>
                        <TD w={70}><CellInput value={r.stockUnit} readonly /></TD>
                        <TD w={160}>
                          <CellSelect value={r.needPO} onChange={v => updatePpap(r.id, "needPO", v)}
                            options={["是（在该流程下达采购需求生成PO）", "否"]} />
                        </TD>
                        <TD w={100}><CellInput value={r.purchaseQty} onChange={v => updatePpap(r.id, "purchaseQty", v)} placeholder="仅支持整数" /></TD>
                        <TD w={100}><input type="date" value={r.needDate} onChange={e => updatePpap(r.id, "needDate", e.target.value)} className="h-6 w-full text-xs border-0 outline-none bg-transparent" /></TD>
                        <TD w={130}><CellInput value={r.accPurchaseAmt} onChange={v => updatePpap(r.id, "accPurchaseAmt", v)} placeholder="精确到小数点后两位" /></TD>
                        <TD w={120}><CellInput value={r.applyLimit} readonly /></TD>
                        <TD w={120}><CellInput value={r.accApplyQty} readonly /></TD>
                        <TD w={110}><CellInput value={r.needSpecial} readonly /></TD>
                        <TD w={100}><CellInput value={r.project} onChange={v => updatePpap(r.id, "project", v)} placeholder="填写项目编码" /></TD>
                        <TD w={140}><CellInput value={r.importReason.join("，")} onChange={v => updatePpap(r.id, "importReason" as any, v)} placeholder="多选框" /></TD>
                        <TD w={150}><CellInput value={r.importReasonDetail} onChange={v => updatePpap(r.id, "importReasonDetail", v)} /></TD>
                        <TD w={130}><CellInput value={r.importValue} onChange={v => updatePpap(r.id, "importValue", v)} placeholder="数字框" /></TD>
                        <TD w={160}>
                          <div className="flex gap-1">
                            <CellInput value={r.supplierName} onChange={v => updatePpap(r.id, "supplierName", v)} placeholder="搜索选择" />
                            <button className="text-[10px] px-1 border border-[#d9d9d9] rounded hover:border-[#1677ff]">搜</button>
                          </div>
                        </TD>
                        <TD w={90}><CellSelect value={r.supplierType || "生产商"} onChange={v => updatePpap(r.id, "supplierType", v)} options={["生产商", "原厂", "代理", "其他"]} /></TD>
                        <TD w={90}><CellSelect value={r.supplierStatus || "老供应"} onChange={v => updatePpap(r.id, "supplierStatus", v)} options={["老供应", "新供应"]} /></TD>
                        <TD w={90}><CellInput value={r.mfgStatus} onChange={v => updatePpap(r.id, "mfgStatus", v)} /></TD>
                        <TD w={100} center><UploadBtn label="上传" /></TD>
                        <TD w={90} center><UploadBtn label="上传" /></TD>
                        <TD w={110} center><UploadBtn label="上传" /></TD>
                        <TD w={120} center><UploadBtn label="上传" /></TD>
                        <TD w={120} center><UploadBtn label="上传" /></TD>
                        <TD w={120} center><UploadBtn label="上传" /></TD>
                        <TD w={90}><CellInput value={r.finalCertStatus} readonly /></TD>
                        <TD w={60} center>
                          <button onClick={() => delPpap(r.id)} className="text-[#ff4d4f] hover:text-[#cf1322]">
                            <Trash2 size={12} />
                          </button>
                        </TD>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button onClick={addPpap}
                className="mt-3 flex items-center gap-1 text-xs text-[#1677ff] hover:text-[#0958d9] transition-colors">
                <Plus size={13} />添加物料
              </button>
            </div>

            {/* ── 附加信息（表格） ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="附加信息（支持添加多条记录）" />
              <div className="overflow-x-auto">
                <table className="border-collapse text-xs" style={{ minWidth: 900 }}>
                  <thead>
                    <tr>
                      <TH w={40}>序号</TH>
                      <TH w={110}>处理方式</TH>
                      <TH w={130}>物料编码文本</TH>
                      <TH w={90}>测试数量</TH>
                      <TH w={120}>归集项目</TH>
                      <TH w={110}>需求日期</TH>
                      <TH w={110}>物料认证状态</TH>
                      <TH w={140}>物料编码</TH>
                      <TH w={60}>操作</TH>
                    </tr>
                  </thead>
                  <tbody>
                    {additionalItems.map((r, idx) => (
                      <tr key={r.id} className="hover:bg-[#fafafa]">
                        <TD w={40} center>{idx + 1}</TD>
                        <TD w={110}><CellSelect value={r.handling} onChange={v => updateAdd(r.id, "handling", v)} options={["自制", "外购", "委外"]} /></TD>
                        <TD w={130}><CellInput value={r.materialCodeText} onChange={v => updateAdd(r.id, "materialCodeText", v)} placeholder="文本框" /></TD>
                        <TD w={90}><CellInput value={r.testQty} onChange={v => updateAdd(r.id, "testQty", v)} placeholder="仅支持整数" /></TD>
                        <TD w={120}><CellInput value={r.project} onChange={v => updateAdd(r.id, "project", v)} placeholder="填写项目编码，点击搜索" /></TD>
                        <TD w={110}><input type="date" value={r.needDate} onChange={e => updateAdd(r.id, "needDate", e.target.value)} className="h-6 w-full text-xs border-0 outline-none bg-transparent" /></TD>
                        <TD w={110}><CellInput value={r.certStatus} readonly /></TD>
                        <TD w={140}>
                          <div className="flex gap-1">
                            <input
                              readOnly value={r.materialCode} placeholder="点击选择物料"
                              className="h-6 flex-1 border border-[#d9d9d9] rounded px-1.5 text-xs bg-white cursor-pointer min-w-0 text-[#1677ff]"
                              onClick={() => openPicker({ table: "add", id: r.id })}
                            />
                            <button
                              type="button"
                              onClick={() => openPicker({ table: "add", id: r.id })}
                              className="h-6 px-1 border border-[#1677ff] text-[#1677ff] rounded hover:bg-[#e6f4ff] transition-colors shrink-0"
                              title="选择物料"
                            >
                              <Search size={10} />
                            </button>
                          </div>
                        </TD>
                        <TD w={60} center>
                          <button onClick={() => delAdd(r.id)} className="text-[#ff4d4f] hover:text-[#cf1322]">
                            <Trash2 size={12} />
                          </button>
                        </TD>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button onClick={addAdd}
                className="mt-3 flex items-center gap-1 text-xs text-[#1677ff] hover:text-[#0958d9] transition-colors">
                <Plus size={13} />添加记录
              </button>
            </div>

            {/* ── PPAP资料明细（表格） ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="PPAP资料明细（表格）" />
              <div className="overflow-x-auto">
                <table className="border-collapse text-xs w-full">
                  <thead>
                    <tr>
                      {PPAP_ITEMS.map((item, idx) => (
                        <th
                          key={idx}
                          className="border border-[#d9d9d9] bg-[#fafafa] px-2 py-2 text-left font-medium text-[#595959] whitespace-nowrap align-top leading-snug"
                          style={{ minWidth: 130 }}
                        >
                          {item}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      {PPAP_ITEMS.map((item, idx) => (
                        <td key={idx} className="border border-[#d9d9d9] px-2 py-2 text-center align-middle" style={{ minWidth: 130, height: 48 }}>
                          <div className="flex flex-col items-center gap-1">
                            <UploadBtn label="点击上传" />
                            {ppapFiles[item] && (
                              <span className="text-[10px] text-[#1677ff] truncate max-w-[110px]">{ppapFiles[item]}</span>
                            )}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── 签字意见 ── */}
            <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
              <SectionTitle label="签字意见" />
              <div className="grid grid-cols-[150px_1fr] items-start gap-x-3">
                <label className="text-xs text-[#595959] text-right pt-2 leading-none">签字意见：</label>
                <textarea value={signComment} onChange={e => setSignComment(e.target.value)} rows={4}
                  placeholder="富文本框，用户手动输入，除文字外，支持添加表格、图片、附件、流程信息、位置信息等，支持选择常用批示语"
                  className="w-full border border-[#d9d9d9] rounded px-2 py-1.5 text-xs outline-none focus:border-[#1677ff] transition-colors resize-none" />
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
    </>
  )
}
