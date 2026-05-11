"use client"

import { useState, useEffect, useMemo } from "react"
import { Plus, Trash2, Search, X, History, GitCompare, ChevronDown, ChevronRight as ChevronRightIcon } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SubstituteRecord, SubstituteStatus, SubstituteSubItem, SubstituteHistRecord, SubType, DataStatus } from "./substitute-material-page"
import { FlowApprovalSection, CurrentNodeBadge, DEMO_APPROVAL_NODES, deriveFlowStatus, ApprovalNode } from "@/components/material-cert-flow/flow-approval-section"
import type { FlowStatus } from "@/components/material-cert-flow/flow-approval-section"
import { MaterialPickerDialog, type FlowMaterial } from "@/components/material-cert-flow/material-picker-dialog"

// ── 共用原语 ──────────────────────────────────────────────────────

function SectionTitle({ label, right }: { label: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4 pb-1.5 border-b-2 border-[#e6a817]">
      <span className="text-sm font-semibold text-[#262626]">{label}</span>
      {right}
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
    <div className="h-8 px-3 flex items-center text-xs text-[#595959] bg-[#fafafa] border border-[#d9d9d9] rounded">
      {value || <span className="text-[#bfbfbf]">-</span>}
    </div>
  )
}

function TextInput({ value, onChange, placeholder, readonly }: {
  value: string; onChange?: (v: string) => void; placeholder?: string; readonly?: boolean
}) {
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

function SelectInput({ value, onChange, options, placeholder, disabled }: {
  value: string; onChange: (v: string) => void; options: { label: string; value: string }[]; placeholder?: string; disabled?: boolean
}) {
  return (
    <select
      value={value} onChange={e => onChange(e.target.value)} disabled={disabled}
      className="h-8 w-full px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors bg-white disabled:bg-[#fafafa] disabled:cursor-not-allowed"
    >
      <option value="">{placeholder ?? "请选择"}</option>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

// ── 替代料多编码 Tag 输入组件 ─────────────────────────────────────

interface SubItemsEditorProps {
  items: SubstituteSubItem[]
  onChange: (items: SubstituteSubItem[]) => void
  readonly?: boolean
}

function SubItemsEditor({ items, onChange, readonly }: SubItemsEditorProps) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [editingIdx, setEditingIdx] = useState<number | null>(null)

  const genId = () => `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`

  const addEmpty = () => {
    onChange([...items, {
      id: genId(), matnrSub: "", subName: "", subSpec: "", subBrand: "",
      subUnit: "件", subQty: "1",
    }])
  }

  const removeItem = (idx: number) => onChange(items.filter((_, i) => i !== idx))

  const updateItem = (idx: number, patch: Partial<SubstituteSubItem>) =>
    onChange(items.map((item, i) => i === idx ? { ...item, ...patch } : item))

  const handlePickerConfirm = (mats: FlowMaterial[]) => {
    const newItems: SubstituteSubItem[] = mats.map(m => ({
      id: genId(),
      matnrSub: m.code, subName: m.name, subSpec: m.spec || "",
      subBrand: "", subUnit: m.unit || "件", subQty: "1",
    }))
    if (editingIdx !== null) {
      // 替换指定行
      const m = newItems[0]
      if (m) updateItem(editingIdx, { matnrSub: m.matnrSub, subName: m.subName, subSpec: m.subSpec, subUnit: m.subUnit })
      setEditingIdx(null)
    } else {
      // 批量追加
      onChange([...items, ...newItems])
    }
  }

  return (
    <>
      <MaterialPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onConfirm={handlePickerConfirm} />

      <div className="border border-[#e8e8e8] rounded-lg overflow-hidden">
        {/* 工具栏 */}
        {!readonly && (
          <div className="flex items-center gap-2 px-3 py-2 bg-[#fafafa] border-b border-[#e8e8e8]">
            <button
              type="button"
              onClick={() => { setEditingIdx(null); setPickerOpen(true) }}
              className="h-6 px-2.5 text-[11px] flex items-center gap-1 border border-[#1677ff] text-[#1677ff] rounded hover:bg-[#e6f4ff] transition-colors"
            >
              <Search className="w-3 h-3" />从物料库选择（支持多选）
            </button>
            <button
              type="button"
              onClick={addEmpty}
              className="h-6 px-2.5 text-[11px] flex items-center gap-1 border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors"
            >
              <Plus className="w-3 h-3" />手动添加行
            </button>
            <span className="text-[11px] text-[#8c8c8c]">已添加 {items.length} 个替代料编码</span>
          </div>
        )}

        {/* 表格 */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse" style={{ minWidth: 860 }}>
            <thead>
              <tr className="bg-[#f5f7fa] border-b border-[#e8e8e8]">
                <th className="w-8 px-2 py-2 text-center font-medium text-[#595959] border-r border-[#f0f0f0]">#</th>
                <th className="px-2 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] w-36">替代物料编码 <span className="text-[#ff4d4f]">*</span></th>
                <th className="px-2 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] w-36">替代物料名称</th>
                <th className="px-2 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] w-32">规格型号</th>
                <th className="px-2 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] w-24">品牌</th>
                <th className="px-2 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] w-16">单位</th>
                <th className="px-2 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] w-16">用量</th>
                {!readonly && <th className="w-12 px-2 py-2 text-center font-medium text-[#595959]">操作</th>}
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={readonly ? 7 : 8} className="py-8 text-center text-[#bfbfbf]">
                    暂无替代料，{readonly ? "请查看历史版本" : "请点击上方按钮添加"}
                  </td>
                </tr>
              ) : items.map((item, idx) => (
                <tr key={item.id} className="border-b border-[#f0f0f0] last:border-b-0 hover:bg-[#fafafa]">
                  <td className="px-2 py-1.5 text-center text-[#8c8c8c] border-r border-[#f0f0f0]">{idx + 1}</td>

                  {/* 替代物料编码 */}
                  <td className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                    {readonly ? (
                      <span className="text-[#1677ff] font-mono">{item.matnrSub}</span>
                    ) : (
                      <div className="flex gap-1">
                        <input
                          value={item.matnrSub}
                          onChange={e => updateItem(idx, { matnrSub: e.target.value })}
                          placeholder="编码"
                          className="h-7 flex-1 px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] font-mono text-[#1677ff] min-w-0"
                        />
                        <button
                          type="button"
                          onClick={() => { setEditingIdx(idx); setPickerOpen(true) }}
                          className="h-7 w-7 flex items-center justify-center border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0"
                        >
                          <Search className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </td>

                  {/* 名称（选择后只读回显） */}
                  <td className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                    {readonly ? (
                      <span className="text-[#262626]">{item.subName}</span>
                    ) : (
                      <div className="h-7 px-2 flex items-center text-xs text-[#595959] bg-[#fafafa] border border-[#f0f0f0] rounded">{item.subName || "-"}</div>
                    )}
                  </td>

                  {/* 规格 */}
                  <td className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                    {readonly ? (
                      <span className="text-[#595959]">{item.subSpec || "-"}</span>
                    ) : (
                      <div className="h-7 px-2 flex items-center text-xs text-[#595959] bg-[#fafafa] border border-[#f0f0f0] rounded">{item.subSpec || "-"}</div>
                    )}
                  </td>

                  {/* 品牌 */}
                  <td className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                    {readonly ? (
                      <span className="text-[#595959]">{item.subBrand || "-"}</span>
                    ) : (
                      <input value={item.subBrand} onChange={e => updateItem(idx, { subBrand: e.target.value })}
                        className="h-7 w-full px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]" />
                    )}
                  </td>

                  {/* 单位 */}
                  <td className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                    {readonly ? (
                      <span className="text-[#595959]">{item.subUnit}</span>
                    ) : (
                      <input value={item.subUnit} onChange={e => updateItem(idx, { subUnit: e.target.value })}
                        className="h-7 w-full px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]" />
                    )}
                  </td>

                  {/* 用量 */}
                  <td className="px-1.5 py-1.5 border-r border-[#f0f0f0]">
                    {readonly ? (
                      <span className="text-[#595959]">{item.subQty}</span>
                    ) : (
                      <input value={item.subQty} type="number" min="0.001" step="1"
                        onChange={e => updateItem(idx, { subQty: e.target.value })}
                        className="h-7 w-full px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]" />
                    )}
                  </td>

                  {/* 删除 */}
                  {!readonly && (
                    <td className="px-2 py-1.5 text-center">
                      <button type="button" onClick={() => removeItem(idx)}
                        className="text-[#ff4d4f] hover:text-[#ff7875] transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

// ── 变更历史面板 ──────────────────────────────────────────────────

const CHG_TYPE_COLOR = {
  "新增": "bg-[#f6ffed] text-[#52c41a] border-[#b7eb8f]",
  "修改": "bg-[#e6f4ff] text-[#1677ff] border-[#91caff]",
  "停用": "bg-[#fff1f0] text-[#ff4d4f] border-[#ffccc7]",
}

function HistoryPanel({ records, matnrOri }: { records: SubstituteHistRecord[]; matnrOri: string }) {
  const filtered = records.filter(r => r.matnrOri === matnrOri)
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set())

  // 按 CHG_ID 分组
  const groups = useMemo(() => {
    const map = new Map<string, SubstituteHistRecord[]>()
    filtered.forEach(r => {
      if (!map.has(r.chgId)) map.set(r.chgId, [])
      map.get(r.chgId)!.push(r)
    })
    return Array.from(map.entries()).map(([chgId, rows]) => ({ chgId, rows }))
  }, [filtered])

  const toggle = (chgId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev)
      next.has(chgId) ? next.delete(chgId) : next.add(chgId)
      return next
    })
  }

  if (groups.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[#bfbfbf] gap-2">
        <History className="w-8 h-8 opacity-30" />
        <span className="text-xs">暂无变更历史</span>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {groups.map(({ chgId, rows }) => {
        const first = rows[0]
        const expanded = expandedGroups.has(chgId)
        return (
          <div key={chgId} className="border border-[#e8e8e8] rounded-lg overflow-hidden">
            {/* 版本标题行 */}
            <button
              type="button"
              className="w-full flex items-center justify-between px-4 py-3 bg-[#fafafa] hover:bg-[#f0f7ff] transition-colors text-left"
              onClick={() => toggle(chgId)}
            >
              <div className="flex items-center gap-3">
                {expanded ? <ChevronDown className="w-3.5 h-3.5 text-[#8c8c8c]" /> : <ChevronRightIcon className="w-3.5 h-3.5 text-[#8c8c8c]" />}
                <span className="text-xs font-semibold text-[#1677ff] font-mono">{chgId}</span>
                <span className="text-[11px] text-[#8c8c8c]">共 {rows.length} 项变更</span>
                {rows.map(r => r.chgType).filter((v, i, a) => a.indexOf(v) === i).map(t => (
                  <span key={t} className={cn("px-1.5 py-0.5 rounded border text-[10px] font-medium", CHG_TYPE_COLOR[t as keyof typeof CHG_TYPE_COLOR])}>
                    {t}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-4 text-[11px] text-[#8c8c8c]">
                <span>操作人：{first.chgUser}</span>
                <span>{first.chgTime}</span>
              </div>
            </button>

            {/* 展开详情 */}
            {expanded && (
              <div className="border-t border-[#f0f0f0]">
                {/* 变更原因 */}
                {first.chgRemark && (
                  <div className="px-4 py-2 bg-[#fffbe6] border-b border-[#ffe58f] text-[11px] text-[#8c6b00]">
                    变更原因：{first.chgRemark}
                  </div>
                )}
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#f5f7fa]">
                      <th className="px-3 py-2 text-left font-medium text-[#595959] border-b border-r border-[#f0f0f0] w-36">涉及替代料编码</th>
                      <th className="px-3 py-2 text-left font-medium text-[#595959] border-b border-r border-[#f0f0f0] w-28">变更字段</th>
                      <th className="px-3 py-2 text-left font-medium text-[#595959] border-b border-r border-[#f0f0f0]">修改前值</th>
                      <th className="px-3 py-2 text-left font-medium text-[#595959] border-b border-r border-[#f0f0f0]">修改后值</th>
                      <th className="px-3 py-2 text-left font-medium text-[#595959] border-b w-20">变更类型</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(r => (
                      <tr key={r.id} className="border-b border-[#f0f0f0] last:border-b-0 hover:bg-[#fafafa]">
                        <td className="px-3 py-2 border-r border-[#f0f0f0]">
                          <span className="font-mono text-[#1677ff]">{r.matnrSub || "-"}</span>
                        </td>
                        <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#262626]">{r.fieldLabel}</td>
                        <td className="px-3 py-2 border-r border-[#f0f0f0]">
                          {r.valueOld ? (
                            <span className="px-2 py-0.5 bg-[#fff1f0] text-[#ff4d4f] rounded line-through">{r.valueOld}</span>
                          ) : (
                            <span className="text-[#bfbfbf]">-</span>
                          )}
                        </td>
                        <td className="px-3 py-2 border-r border-[#f0f0f0]">
                          {r.valueNew ? (
                            <span className="px-2 py-0.5 bg-[#f6ffed] text-[#52c41a] rounded">{r.valueNew}</span>
                          ) : (
                            <span className="text-[#bfbfbf]">-</span>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <span className={cn("px-1.5 py-0.5 rounded border text-[10px] font-medium", CHG_TYPE_COLOR[r.chgType])}>
                            {r.chgType}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Props ──────────────────────────────────────────────────────────

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialData: SubstituteRecord | null
  histRecords: SubstituteHistRecord[]
  onSave: (data: Omit<SubstituteRecord, "id">) => void
  onStatusChange?: (id: string, status: SubstituteStatus) => void
}

// ── 主表单 ─────────────────────────────────────────────────────────

export function SubstituteMaterialFormDialog({ open, onOpenChange, initialData, histRecords, onSave, onStatusChange }: Props) {
  const isEdit = !!initialData
  const [tab, setTab] = useState<"base" | "history">("base")

  // ── 审批流 ──
  const [approvalNodes, setApprovalNodes] = useState<ApprovalNode[]>(DEMO_APPROVAL_NODES)
  const [flowStatus, setFlowStatus] = useState<FlowStatus>(initialData?.status ?? "草稿")

  const handleNodesChange = (nodes: ApprovalNode[]) => {
    setApprovalNodes(nodes)
    const s = deriveFlowStatus(nodes)
    setFlowStatus(s)
    if (initialData) onStatusChange?.(initialData.id, s)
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

  // ── 主物料信息 ──
  const today = new Date().toISOString().split("T")[0]
  const [origPickerOpen, setOrigPickerOpen] = useState(false)
  const [base, setBase] = useState<Omit<SubstituteRecord, "id" | "subItems" | "status">>({
    orgId: "1000", werks: "1001", matnrOri: "", oriName: "", oriSpec: "", oriUnit: "件", oriQty: "1",
    pspid: "", subType: "1", vdatu: today, bdatu: "9999-12-31",
    dataStatus: "A", subVer: "V1.0",
    creator: "当前用户", createDate: today, modifier: "", modifyDate: "",
    substituteReason: "",
  })

  // ── 替代料列表 ──
  const [subItems, setSubItems] = useState<SubstituteSubItem[]>([])

  const readonly = flowStatus === "已完成" || flowStatus === "审核中"

  useEffect(() => {
    if (initialData) {
      setBase({
        orgId: initialData.orgId, werks: initialData.werks,
        matnrOri: initialData.matnrOri, oriName: initialData.oriName,
        oriSpec: initialData.oriSpec, oriUnit: initialData.oriUnit, oriQty: initialData.oriQty,
        pspid: initialData.pspid, subType: initialData.subType,
        vdatu: initialData.vdatu, bdatu: initialData.bdatu,
        dataStatus: initialData.dataStatus, subVer: initialData.subVer,
        creator: initialData.creator, createDate: initialData.createDate,
        modifier: initialData.modifier, modifyDate: initialData.modifyDate,
        substituteReason: initialData.substituteReason,
      })
      setSubItems(initialData.subItems)
      setFlowStatus(initialData.status)
    } else {
      setBase({
        orgId: "1000", werks: "1001", matnrOri: "", oriName: "", oriSpec: "", oriUnit: "件", oriQty: "1",
        pspid: "", subType: "1", vdatu: today, bdatu: "9999-12-31",
        dataStatus: "A", subVer: "V1.0",
        creator: "当前用户", createDate: today, modifier: "", modifyDate: "",
        substituteReason: "",
      })
      setSubItems([])
      setFlowStatus("草稿")
    }
    setTab("base")
  }, [initialData])

  const handleOrigPickerConfirm = (mats: FlowMaterial[]) => {
    const m = mats[0]
    if (!m) return
    setBase(prev => ({ ...prev, matnrOri: m.code, oriName: m.name, oriSpec: m.spec || "", oriUnit: m.unit || "件" }))
  }

  const handleSave = () => {
    onSave({ ...base, subItems, status: flowStatus as SubstituteStatus })
  }

  const SUB_TYPE_OPTIONS = [{ value: "1", label: "全局替代" }, { value: "2", label: "项目替代" }]
  const DATA_STATUS_OPTIONS = [{ value: "A", label: "激活" }, { value: "I", label: "失效" }, { value: "D", label: "作废" }]
  const WERKS_OPTIONS = [{ value: "1001", label: "1001 - 深圳工厂" }, { value: "1002", label: "1002 - 上海工厂" }]

  // ── 新建弹窗（紧凑尺寸） ──
  if (!isEdit) {
    return (
      <>
        <MaterialPickerDialog open={origPickerOpen} onOpenChange={setOrigPickerOpen} onConfirm={handleOrigPickerConfirm} />
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent
            className="p-0 overflow-hidden flex flex-col gap-0"
            style={{ width: "min(960px, 95vw)", maxWidth: "960px", maxHeight: "88vh" }}
          >
            {/* 标题栏 */}
            <DialogHeader className="px-5 py-3.5 border-b border-[#e8e8e8] flex-shrink-0 bg-white">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-sm font-semibold text-[#262626]">
                  新建替代料关系
                </DialogTitle>
                <span className="text-[11px] text-[#8c8c8c]">
                  维度优先级：组织 › 工厂 › 项目替代 › 全局替代
                </span>
              </div>
            </DialogHeader>

            {/* 主体滚动区 */}
            <div className="flex-1 overflow-y-auto bg-[#f5f5f5] px-5 py-4 space-y-3">

              {/* 基础维度 */}
              <div className="bg-white rounded-lg border border-[#e8e8e8] px-5 py-4">
                <SectionTitle label="基础维度信息" />
                <div className="grid grid-cols-4 gap-x-5 gap-y-3">
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="组织编码" />
                    <ReadonlyField value={base.orgId} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="工厂" required />
                    <SelectInput
                      value={base.werks}
                      onChange={v => setBase(p => ({ ...p, werks: v }))}
                      options={WERKS_OPTIONS}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="替代类型" required />
                    <SelectInput
                      value={base.subType}
                      onChange={v => setBase(p => ({ ...p, subType: v as SubType }))}
                      options={SUB_TYPE_OPTIONS}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="项目WBS" />
                    <TextInput
                      value={base.pspid}
                      onChange={v => setBase(p => ({ ...p, pspid: v }))}
                      placeholder={base.subType === "1" ? "全局替代，留空" : "请输入项目WBS"}
                      readonly={base.subType === "1"}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="生效日期" required />
                    <input type="date" value={base.vdatu}
                      onChange={e => setBase(p => ({ ...p, vdatu: e.target.value }))}
                      className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="失效日期" />
                    <input type="date" value={base.bdatu === "9999-12-31" ? "" : base.bdatu}
                      onChange={e => setBase(p => ({ ...p, bdatu: e.target.value || "9999-12-31" }))}
                      placeholder="空 = 长期有效"
                      className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="数据状态" />
                    <SelectInput
                      value={base.dataStatus}
                      onChange={v => setBase(p => ({ ...p, dataStatus: v as DataStatus }))}
                      options={DATA_STATUS_OPTIONS}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="版本号" />
                    <ReadonlyField value={base.subVer} />
                  </div>
                </div>
              </div>

              {/* 主物料信息 */}
              <div className="bg-white rounded-lg border border-[#e8e8e8] px-5 py-4">
                <SectionTitle
                  label="主物料信息（MATNR_ORI）"
                  right={
                    <button
                      type="button"
                      onClick={() => setOrigPickerOpen(true)}
                      className="flex items-center gap-1.5 h-7 px-3 rounded text-xs border border-[#1677ff] text-[#1677ff] hover:bg-[#e6f4ff] transition-colors"
                    >
                      <Search className="w-3 h-3" />从物料库选择
                    </button>
                  }
                />
                <div className="grid grid-cols-4 gap-x-5 gap-y-3">
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="主物料编码" required />
                    <div className="flex gap-1">
                      <input
                        value={base.matnrOri}
                        onChange={e => setBase(p => ({ ...p, matnrOri: e.target.value }))}
                        placeholder="物料编码"
                        className="h-8 flex-1 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] font-mono text-[#1677ff]"
                      />
                      <button
                        type="button"
                        onClick={() => setOrigPickerOpen(true)}
                        className="h-8 w-8 flex items-center justify-center border border-[#d9d9d9] rounded hover:border-[#1677ff] hover:text-[#1677ff] transition-colors shrink-0"
                      >
                        <Search className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="主物料名称" />
                    <div className="h-8 px-3 flex items-center text-xs bg-[#fafafa] border border-[#d9d9d9] rounded text-[#262626]">
                      {base.oriName || <span className="text-[#bfbfbf]">选择物料后自动带出</span>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="规格型号" />
                    <ReadonlyField value={base.oriSpec} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <FieldLabel label="用量 / 单位" />
                    <div className="flex gap-2">
                      <TextInput value={base.oriQty} onChange={v => setBase(p => ({ ...p, oriQty: v }))} />
                      <TextInput value={base.oriUnit} onChange={v => setBase(p => ({ ...p, oriUnit: v }))} />
                    </div>
                  </div>
                  <div className="col-span-4 flex flex-col gap-1">
                    <FieldLabel label="替代原因" />
                    <textarea
                      value={base.substituteReason}
                      onChange={e => setBase(p => ({ ...p, substituteReason: e.target.value }))}
                      rows={2}
                      placeholder="请填写物料替代原因，如：供应商停产、采购降本等"
                      className="w-full px-3 py-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* 替代料列表（多编码��� */}
              <div className="bg-white rounded-lg border border-[#e8e8e8] px-5 py-4">
                <SectionTitle
                  label="替代料列表（MATNR_SUB）"
                  right={
                    <span className="text-[11px] text-[#8c8c8c]">
                      支持多个替代料编码，形成 1 : N 映射关系
                    </span>
                  }
                />
                <SubItemsEditor items={subItems} onChange={setSubItems} />
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="px-5 py-3 border-t border-[#e8e8e8] flex items-center justify-end gap-2 flex-shrink-0 bg-white">
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={() => onOpenChange(false)}>取消</Button>
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={handleSave}>保存草稿</Button>
              <Button size="sm" className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
                onClick={() => { handleSave(); handleSubmitFlow() }}>
                提交审核
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </>
    )
  }

  // ── 编辑/查看弹窗（全屏，含变更历史） ──
  return (
    <>
      <MaterialPickerDialog open={origPickerOpen} onOpenChange={setOrigPickerOpen} onConfirm={handleOrigPickerConfirm} />

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="p-0 overflow-hidden flex flex-col gap-0 !rounded-none"
          style={{ width: "100vw", height: "100vh", maxWidth: "100vw", maxHeight: "100vh" }}
        >
          {/* 顶部标题栏 */}
          <DialogHeader className="px-6 py-3 border-b border-[#e8e8e8] flex-shrink-0 bg-white">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-base font-semibold text-[#1677ff]">
                替代料维护
              </DialogTitle>
              <div className="flex items-center gap-3">
                {flowStatus === "审核中" && (
                  <CurrentNodeBadge nodeName={approvalNodes.find(n => n.approvers.some(a => a.status === "processing"))?.nodeName ?? "审核中"} />
                )}
                <span className="text-xs text-[#8c8c8c]">
                  主物料：<span className="text-[#262626] font-medium">{base.matnrOri || "-"}</span>
                  <span className="mx-1 text-[#d9d9d9]">|</span>
                  版本：<span className="text-[#262626] font-medium">{base.subVer}</span>
                </span>
              </div>
            </div>
          </DialogHeader>

          {/* Tab 切换 */}
          <div className="flex items-center border-b border-[#e8e8e8] bg-white px-6 flex-shrink-0">
            {([
              { key: "base", label: "基本信息与替代料" },
              { key: "history", label: "变更历史", icon: <History className="w-3.5 h-3.5" /> },
            ] as const).map(t => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors",
                  tab === t.key
                    ? "border-[#1677ff] text-[#1677ff]"
                    : "border-transparent text-[#8c8c8c] hover:text-[#595959]"
                )}
              >
                {"icon" in t && t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* 主体 */}
          <div className="flex-1 overflow-y-auto bg-[#f5f5f5] px-6 py-4 space-y-4">

            {tab === "base" && (
              <>
                {/* 基础维度 */}
                <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
                  <SectionTitle label="基础维度信息" />
                  <div className="grid grid-cols-4 gap-x-6 gap-y-3">
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="组织编码" />
                      <ReadonlyField value={base.orgId} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="工厂" required />
                      <SelectInput
                        value={base.werks}
                        onChange={v => setBase(p => ({ ...p, werks: v }))}
                        options={WERKS_OPTIONS}
                        disabled={readonly}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="替代类型" required />
                      <SelectInput
                        value={base.subType}
                        onChange={v => setBase(p => ({ ...p, subType: v as SubType }))}
                        options={SUB_TYPE_OPTIONS}
                        disabled={readonly}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="项目WBS" />
                      <TextInput
                        value={base.pspid}
                        onChange={v => setBase(p => ({ ...p, pspid: v }))}
                        placeholder={base.subType === "1" ? "全局替代，留空" : "请输入项目WBS"}
                        readonly={readonly || base.subType === "1"}
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <FieldLabel label="生效日期" required />
                      <input type="date" value={base.vdatu}
                        onChange={e => setBase(p => ({ ...p, vdatu: e.target.value }))}
                        disabled={readonly}
                        className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] disabled:bg-[#fafafa]" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="失效日期" />
                      <input type="date" value={base.bdatu === "9999-12-31" ? "" : base.bdatu}
                        onChange={e => setBase(p => ({ ...p, bdatu: e.target.value || "9999-12-31" }))}
                        disabled={readonly}
                        placeholder="空=长期有效"
                        className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] disabled:bg-[#fafafa]" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="数据状态" />
                      <SelectInput
                        value={base.dataStatus}
                        onChange={v => setBase(p => ({ ...p, dataStatus: v as DataStatus }))}
                        options={DATA_STATUS_OPTIONS}
                        disabled={readonly}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="版本号" />
                      <ReadonlyField value={base.subVer} />
                    </div>
                  </div>
                </div>

                {/* 主物料信息 */}
                <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
                  <SectionTitle
                    label="主物料信息（原料）"
                    right={
                      !readonly && (
                        <button
                          type="button"
                          onClick={() => setOrigPickerOpen(true)}
                          className="flex items-center gap-1.5 h-7 px-3 rounded text-xs border border-[#1677ff] text-[#1677ff] hover:bg-[#e6f4ff] transition-colors"
                        >
                          <Search className="w-3 h-3" />从物料库选择
                        </button>
                      )
                    }
                  />
                  <div className="grid grid-cols-4 gap-x-6 gap-y-3">
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="主物料编码 (MATNR_ORI)" required />
                      <div className="flex gap-1">
                        <input
                          value={base.matnrOri}
                          onChange={e => setBase(p => ({ ...p, matnrOri: e.target.value }))}
                          placeholder="物料编码"
                          readOnly={readonly}
                          className={cn(
                            "h-8 flex-1 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] font-mono text-[#1677ff] transition-colors",
                            readonly && "bg-[#fafafa] cursor-not-allowed"
                          )}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="主物料名称" />
                      <div className="h-8 px-3 flex items-center text-xs text-[#262626] bg-[#fafafa] border border-[#d9d9d9] rounded">
                        {base.oriName || <span className="text-[#bfbfbf]">选择物料后自动带出</span>}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="规格型号" />
                      <ReadonlyField value={base.oriSpec} />
                    </div>
                    <div className="flex flex-col gap-1 col-span-1">
                      <FieldLabel label="用量" />
                      <div className="flex gap-2">
                        <TextInput value={base.oriQty} onChange={v => setBase(p => ({ ...p, oriQty: v }))} readonly={readonly} />
                        <TextInput value={base.oriUnit} onChange={v => setBase(p => ({ ...p, oriUnit: v }))} readonly={readonly} />
                      </div>
                    </div>
                    <div className="col-span-4 flex flex-col gap-1">
                      <FieldLabel label="替代原因" />
                      <textarea
                        value={base.substituteReason}
                        onChange={e => setBase(p => ({ ...p, substituteReason: e.target.value }))}
                        rows={2}
                        readOnly={readonly}
                        placeholder="请填写物料替代原因"
                        className={cn(
                          "w-full px-3 py-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] resize-none transition-colors",
                          readonly && "bg-[#fafafa] cursor-not-allowed"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* 替代料列表（多编码） */}
                <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
                  <SectionTitle
                    label={`替代料列表（MATNR_SUB）— 可多个`}
                    right={
                      <span className="text-[11px] text-[#8c8c8c]">
                        一个主物料可对应多个替代料编码，形成 1 : N 映射
                      </span>
                    }
                  />
                  <SubItemsEditor items={subItems} onChange={setSubItems} readonly={readonly} />
                </div>

                {/* 审批流 */}
                <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
                  <FlowApprovalSection nodes={approvalNodes} onNodesChange={handleNodesChange} />
                </div>

                {/* 创建/修改信息 */}
                <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
                  <SectionTitle label="操作信息" />
                  <div className="grid grid-cols-4 gap-x-6 gap-y-3">
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="创建人" />
                      <ReadonlyField value={base.creator} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="创建日期" />
                      <ReadonlyField value={base.createDate} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="最后修改人" />
                      <ReadonlyField value={base.modifier || "-"} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <FieldLabel label="最后修改日期" />
                      <ReadonlyField value={base.modifyDate || "-"} />
                    </div>
                  </div>
                </div>
              </>
            )}

            {tab === "history" && (
              <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
                <SectionTitle
                  label="变更历史（ZMM_MAT_SUBST_HIST）"
                  right={
                    <span className="flex items-center gap-1 text-[11px] text-[#8c8c8c]">
                      <GitCompare className="w-3.5 h-3.5" />
                      按变更流水号分组展示，点击展开详情
                    </span>
                  }
                />
                <HistoryPanel records={histRecords} matnrOri={base.matnrOri} />
              </div>
            )}
          </div>

          {/* 底部按钮 */}
          <div className="px-6 py-3 border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0 bg-white">
            <div className="flex items-center gap-2">
              {(["草稿", "审核中", "已完成", "已驳回"] as FlowStatus[]).map(s => (
                flowStatus === s && (
                  <span key={s} className={cn(
                    "text-xs px-2 py-1 rounded font-medium",
                    s === "草稿" && "text-[#8c8c8c] bg-[#f5f5f5]",
                    s === "审核中" && "text-[#1677ff] bg-[#e6f4ff]",
                    s === "已完成" && "text-[#52c41a] bg-[#f6ffed]",
                    s === "已驳回" && "text-[#ff4d4f] bg-[#fff1f0]",
                  )}>{s}</span>
                )
              ))}
              <span className="text-[11px] text-[#8c8c8c] ml-2">版本：{base.subVer}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={() => onOpenChange(false)}>取消</Button>
              {(flowStatus === "草稿" || flowStatus === "已驳回") && (
                <Button variant="outline" size="sm" className="h-8 px-5 text-xs" onClick={handleSave}>保存</Button>
              )}
              {(flowStatus === "草稿" || flowStatus === "已驳回") && (
                <Button size="sm" className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
                  onClick={() => { handleSave(); handleSubmitFlow() }}>
                  {flowStatus === "已驳回" ? "重新提交" : "提交审核"}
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
