"use client"

import { useState } from "react"
import { Plus, Search, Trash2, RefreshCw, Download, FileText, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SmallBatchFormDialog } from "./small-batch-form"
import { useCertFlow } from "./cert-flow-store"
import type { ApprovalNode } from "./flow-approval-section"

export interface SmallBatchRecord {
  id: string
  serialNo: string
  title: string
  applicant: string
  applyDate: string
  company: string
  rdEngineer: string
  purchaseEngineer: string
  mcEngineer: string
  purchaseReason: string
  deliveryAddress: string
  contactPerson: string
  status: "草稿" | "审核中" | "已完成" | "已驳回"
  approvalNodes?: ApprovalNode[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  materials?: any[]
  sourceId?: string
  sourceStage?: string
}


const STATUS_COLOR: Record<string, string> = {
  草稿: "bg-[#f5f5f5] text-[#8c8c8c]",
  审核中: "bg-[#e6f4ff] text-[#1677ff]",
  已完成: "bg-[#f6ffed] text-[#52c41a]",
  已驳回: "bg-[#fff1f0] text-[#ff4d4f]",
}

export function SmallBatchPage() {
  const { smallBatches: records, setSmallBatches: setRecords, promoteRecord, isPromoted } = useCertFlow()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<SmallBatchRecord | null>(null)
  const [page, setPage] = useState(1)
  const [promoteMsg, setPromoteMsg] = useState<string | null>(null)
  const PAGE_SIZE = 10

  const filtered = records.filter(
    r => r.serialNo.toLowerCase().includes(searchQuery.toLowerCase()) || r.title.includes(searchQuery) || r.applicant.includes(searchQuery)
  )
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageData = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const selectAll = filtered.length > 0 && filtered.every(r => selectedIds.includes(r.id))
  const toggleAll = () => setSelectedIds(selectAll ? [] : filtered.map(r => r.id))
  const toggleSelect = (id: string) => setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleSave = (data: Omit<SmallBatchRecord, "id" | "status">) => {
    if (editingRecord) {
      setRecords(prev => prev.map(r => r.id === editingRecord.id ? { ...r, ...data } : r))
    } else {
      setRecords(prev => [{ id: Date.now().toString(), status: "草稿", ...data }, ...prev])
    }
    setFormOpen(false)
    setEditingRecord(null)
  }

  const handleStatusChange = (id: string, status: SmallBatchRecord["status"], nodes?: ApprovalNode[]) => {
    setRecords(prev => {
      const updated = prev.map(r => r.id === id ? { ...r, status, ...(nodes ? { approvalNodes: nodes } : {}) } : r)
      if (status === "已完成") {
        const rec = updated.find(r => r.id === id)
        if (rec) {
          const result = promoteRecord("smallBatch", id, {
            applicant: rec.applicant,
            company: rec.company,
            rdEngineer: rec.rdEngineer,
            purchaseEngineer: rec.purchaseEngineer,
            mcEngineer: rec.mcEngineer,
            deliveryAddress: rec.deliveryAddress,
            contactPerson: rec.contactPerson,
            purchaseReason: rec.purchaseReason,
          })
          if (result.promoted) {
            setTimeout(() => {
              setPromoteMsg("审核通过！已自动在【PPAP】创建草稿记录。")
              setTimeout(() => setPromoteMsg(null), 4000)
            }, 0)
          }
        }
      }
      return updated
    })
    if (editingRecord?.id === id) {
      setEditingRecord(prev => prev ? { ...prev, status, ...(nodes ? { approvalNodes: nodes } : {}) } : null)
    }
  }

  const handlePromoteManual = (rec: SmallBatchRecord) => {
    if (rec.status !== "已完成") {
      setPromoteMsg("只有状态为【已完成】的记录才能推进到下一阶段。")
      setTimeout(() => setPromoteMsg(null), 3000)
      return
    }
    const result = promoteRecord("smallBatch", rec.id, {
      applicant: rec.applicant,
      company: rec.company,
      rdEngineer: rec.rdEngineer,
      purchaseEngineer: rec.purchaseEngineer,
      mcEngineer: rec.mcEngineer,
      deliveryAddress: rec.deliveryAddress,
      contactPerson: rec.contactPerson,
      purchaseReason: rec.purchaseReason,
    })
    if (result.promoted) {
      setPromoteMsg("已成功推进到【PPAP】，请切换菜单查看。")
    } else {
      setPromoteMsg("该记录已推进过，请勿重复操作。")
    }
    setTimeout(() => setPromoteMsg(null), 4000)
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-[#f5f6fa]">
      <div className="bg-white border-b border-[#e8e8e8] px-5 py-3 flex items-center gap-2 flex-shrink-0">
        <span className="text-sm font-semibold text-[#262626] mr-3">小批导入流程</span>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#bfbfbf]" />
          <input value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setPage(1) }} placeholder="搜索流水号/标题/申请人"
            className="h-7 pl-8 pr-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] w-52" />
        </div>
        <div className="flex-1" />
        <Button size="sm" className="h-7 text-xs px-3 bg-[#1677ff] hover:bg-[#0958d9]" onClick={() => { setEditingRecord(null); setFormOpen(true) }}>
          <Plus className="w-3.5 h-3.5 mr-1" />新建
        </Button>
        <Button size="sm" variant="outline" className="h-7 text-xs px-3" disabled={selectedIds.length === 0} onClick={() => { setRecords(prev => prev.filter(r => !selectedIds.includes(r.id))); setSelectedIds([]) }}>
          <Trash2 className="w-3.5 h-3.5 mr-1" />删除
        </Button>
        <Button size="sm" variant="outline" className="h-7 text-xs px-3"><RefreshCw className="w-3.5 h-3.5 mr-1" />刷新</Button>
        <Button size="sm" variant="outline" className="h-7 text-xs px-3"><Download className="w-3.5 h-3.5 mr-1" />导出</Button>
      </div>

      {promoteMsg && (
        <div className="mx-5 mt-3 px-4 py-2.5 bg-[#f6ffed] border border-[#b7eb8f] rounded text-xs text-[#52c41a] flex items-center gap-2 flex-shrink-0">
          <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
          {promoteMsg}
        </div>
      )}

      <div className="mx-5 mt-3 mb-1 flex items-center gap-0 flex-shrink-0">
        {[
          { label: "样品导入流程", active: false },
          { label: "小批导入流程", active: true },
          { label: "PPAP", active: false },
          { label: "特批流程", active: false },
        ].map((step, i, arr) => (
          <div key={step.label} className="flex items-center">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium ${
              step.active ? "bg-[#1677ff] text-white" : i < 1 ? "bg-[#52c41a] text-white" : "bg-[#f0f0f0] text-[#8c8c8c]"
            }`}>
              <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                step.active ? "bg-white text-[#1677ff]" : i < 1 ? "bg-white text-[#52c41a]" : "bg-[#d9d9d9] text-white"
              }`}>{i + 1}</span>
              {step.label}
            </div>
            {i < arr.length - 1 && (
              <div className="flex items-center px-1">
                <svg className="w-4 h-4 text-[#d9d9d9]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-auto px-5 py-4">
        <div className="bg-white rounded border border-[#e8e8e8] overflow-hidden">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#fafafa] border-b border-[#e8e8e8]">
                <th className="w-10 px-3 py-2.5 text-center"><input type="checkbox" checked={selectAll} onChange={toggleAll} className="w-3.5 h-3.5 accent-[#1677ff]" /></th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959]">#</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">流水号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] min-w-[200px]">标题</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">来源阶段</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">申请人</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">申请日期</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">所属公司</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">对接研发工程师</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">对接采购工程师</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap">对接MC工程师</th>
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] whitespace-nowrap">状态</th>
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody>
              {pageData.map((r, i) => (
                <tr key={r.id} className="border-b border-[#f0f0f0] hover:bg-[#fafafa] group">
                  <td className="px-3 py-2.5 text-center"><input type="checkbox" checked={selectedIds.includes(r.id)} onChange={() => toggleSelect(r.id)} className="w-3.5 h-3.5 accent-[#1677ff]" /></td>
                  <td className="px-3 py-2.5 text-[#8c8c8c]">{(currentPage - 1) * PAGE_SIZE + i + 1}</td>
                  <td className="px-3 py-2.5 text-[#1677ff] font-medium whitespace-nowrap">{r.serialNo}</td>
                  <td className="px-3 py-2.5 text-[#262626] max-w-[220px] truncate" title={r.title}>{r.title}</td>
                  <td className="px-3 py-2.5">
                    {(r as any).sourceStage === "sample" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#e6f4ff] text-[#1677ff] rounded text-[10px] font-medium">
                        <ArrowRight className="w-2.5 h-2.5" />样品导入
                      </span>
                    ) : <span className="text-[#bfbfbf]">-</span>}
                  </td>
                  <td className="px-3 py-2.5 text-[#262626]">{r.applicant}</td>
                  <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{r.applyDate}</td>
                  <td className="px-3 py-2.5 text-[#595959]">{r.company}</td>
                  <td className="px-3 py-2.5 text-[#595959]">{r.rdEngineer}</td>
                  <td className="px-3 py-2.5 text-[#595959]">{r.purchaseEngineer}</td>
                  <td className="px-3 py-2.5 text-[#595959]">{r.mcEngineer}</td>
                  <td className="px-3 py-2.5 text-center"><span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium ${STATUS_COLOR[r.status]}`}>{r.status}</span></td>
                  <td className="px-3 py-2.5 text-center">
                    <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-1 text-[#1677ff] hover:bg-[#e6f4ff] rounded" onClick={() => { setEditingRecord(r); setFormOpen(true) }}><FileText className="w-3.5 h-3.5" /></button>
                      {r.status === "已完成" && (
                        <button
                          className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors ${
                            isPromoted("smallBatch", r.id)
                              ? "bg-[#f5f5f5] text-[#bfbfbf] cursor-not-allowed"
                              : "bg-[#f6ffed] text-[#52c41a] hover:bg-[#d9f7be]"
                          }`}
                          onClick={() => !isPromoted("smallBatch", r.id) && handlePromoteManual(r)}
                        >
                          <ArrowRight className="w-3 h-3" />
                          {isPromoted("smallBatch", r.id) ? "已推进" : "推进"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {pageData.length === 0 && <tr><td colSpan={12} className="py-12 text-center text-[#bfbfbf] text-xs">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-[#8c8c8c]">共 {filtered.length} 条，每页 {PAGE_SIZE} 条</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
              className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] bg-white hover:border-[#1677ff] hover:text-[#1677ff] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)}
                className={`h-6 min-w-[24px] px-1.5 flex items-center justify-center rounded border text-xs transition-colors ${currentPage === p ? "border-[#1677ff] bg-[#1677ff] text-white" : "border-[#d9d9d9] bg-white text-[#262626] hover:border-[#1677ff] hover:text-[#1677ff]"}`}>
                {p}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
              className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] bg-white hover:border-[#1677ff] hover:text-[#1677ff] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <SmallBatchFormDialog open={formOpen} onOpenChange={open => { setFormOpen(open); if (!open) setEditingRecord(null) }} initialData={editingRecord} onSave={handleSave} onStatusChange={handleStatusChange} />
    </div>
  )
}
