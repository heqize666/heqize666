"use client"

import { useState } from "react"
import { Plus, Search, Trash2, RefreshCw, Download, FileText, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { PreferRestrictFormDialog } from "./prefer-restrict-form"

// ── 类型 ──────────────────────────────────────────────────────────

export type PreferRestrictStatus = "草稿" | "审核中" | "已完成" | "已驳回"

export interface PreferRestrictRecord {
  id: string
  serialNo: string
  title: string
  urgency: string
  applicant: string
  applyDate: string
  empNo: string
  post: string
  company: string
  dept: string
  bizOrg: string
  materialApplyType: string
  forbidType: string
  reason: string
  status: PreferRestrictStatus
}

// ── Mock 数据 ─────────────────────────────────────────────────────

const MOCK: PreferRestrictRecord[] = [
  {
    id: "1",
    serialNo: "PRM-20260408-0001",
    title: "物料优限禁选申请单-王星星-2026-04-08",
    urgency: "正常",
    applicant: "王星星",
    applyDate: "2026-04-08",
    empNo: "10001402",
    post: "数字化运维工程师",
    company: "拉普拉斯集团",
    dept: "集团数智化/运维部",
    bizOrg: "拉普拉斯集团",
    materialApplyType: "优选",
    forbidType: "",
    reason: "该供应商产品质量稳定，建议优选",
    status: "审核中",
  },
  {
    id: "2",
    serialNo: "PRM-20260320-0002",
    title: "物料优限禁选申请单-陈明-2026-03-20",
    urgency: "重要",
    applicant: "陈明",
    applyDate: "2026-03-20",
    empNo: "10001233",
    post: "采购工程师",
    company: "拉普拉斯集团",
    dept: "采购部",
    bizOrg: "拉普拉斯集团",
    materialApplyType: "禁选",
    forbidType: "供应商退出/停产/物料停用",
    reason: "供应商已停产，不再采购",
    status: "已完成",
  },
  {
    id: "3",
    serialNo: "PRM-20260310-0003",
    title: "物料优限禁选申请单-刘工-2026-03-10",
    urgency: "紧急",
    applicant: "刘工",
    applyDate: "2026-03-10",
    empNo: "10001089",
    post: "研发工程师",
    company: "拉普拉斯集团",
    dept: "研发部",
    bizOrg: "拉普拉斯集团",
    materialApplyType: "限选",
    forbidType: "",
    reason: "仅限特定项目使用",
    status: "草稿",
  },
  {
    id: "4",
    serialNo: "PRM-20260225-0004",
    title: "物料优限禁选申请单-张工-2026-02-25",
    urgency: "要命",
    applicant: "张工",
    applyDate: "2026-02-25",
    empNo: "10000921",
    post: "质量工程师",
    company: "拉普拉斯集团",
    dept: "质量部",
    bizOrg: "拉普拉斯集团",
    materialApplyType: "禁用",
    forbidType: "品质红线/质量问题",
    reason: "该批次物料存在严重质量问题",
    status: "已驳回",
  },
]

// ── 状态色 ────────────────────────────────────────────────────────

const STATUS_COLOR: Record<PreferRestrictStatus, string> = {
  草稿:  "bg-[#f5f5f5] text-[#8c8c8c]",
  审核中: "bg-[#e6f4ff] text-[#1677ff]",
  已完成: "bg-[#f6ffed] text-[#52c41a]",
  已驳回: "bg-[#fff1f0] text-[#ff4d4f]",
}

// ── 表格列定义 ────────────────────────────────────────────────────

const COLS: { key: keyof PreferRestrictRecord; label: string; w: number }[] = [
  { key: "serialNo",          label: "流水号",         w: 180 },
  { key: "title",             label: "标题",           w: 260 },
  { key: "applicant",         label: "申请人",         w: 80  },
  { key: "applyDate",         label: "申请日期",       w: 100 },
  { key: "company",           label: "所属公司",       w: 120 },
  { key: "materialApplyType", label: "物料申请类型",   w: 100 },
  { key: "forbidType",        label: "禁选/禁用类型",  w: 160 },
  { key: "reason",            label: "优限禁选理由说明", w: 200 },
  { key: "urgency",           label: "紧急程度",       w: 80  },
  { key: "status",            label: "状态",           w: 80  },
]

// ── 主组件 ────────────────────────────────────────────────────────

export function PreferRestrictPage() {
  const [records, setRecords] = useState<PreferRestrictRecord[]>(MOCK)
  const [formOpen, setFormOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<PreferRestrictRecord | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [searchText, setSearchText] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 20

  const filtered = records.filter(r =>
    r.serialNo.toLowerCase().includes(searchText.toLowerCase()) ||
    r.title.includes(searchText) ||
    r.applicant.includes(searchText)
  )
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const allSelected = paged.length > 0 && paged.every(r => selectedIds.includes(r.id))
  const toggleAll = () => setSelectedIds(allSelected ? [] : paged.map(r => r.id))
  const toggleOne = (id: string) =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleSave = (data: Omit<PreferRestrictRecord, "id" | "status">) => {
    if (editingRecord) {
      setRecords(prev => prev.map(r => r.id === editingRecord.id ? { ...r, ...data } : r))
    } else {
      setRecords(prev => [{
        id: Date.now().toString(),
        status: "草稿",
        serialNo: `PRM-${data.applyDate.replace(/-/g, "")}-${String(records.length + 1).padStart(4, "0")}`,
        ...data,
      }, ...prev])
    }
    setFormOpen(false)
    setEditingRecord(null)
  }

  const handleStatusChange = (id: string, status: PreferRestrictStatus) => {
    setRecords(prev => prev.map(r => r.id === id ? { ...r, status } : r))
    if (editingRecord?.id === id) setEditingRecord(prev => prev ? { ...prev, status } : null)
  }

  const handleDelete = () => {
    setRecords(prev => prev.filter(r => !selectedIds.includes(r.id)))
    setSelectedIds([])
  }

  const openForm = (record: PreferRestrictRecord | null) => {
    setEditingRecord(record)
    setFormOpen(true)
  }

  return (
    <div className="flex flex-col h-full bg-[#f5f5f5]">
      {/* 工具栏 */}
      <div className="px-4 py-2.5 bg-white border-b border-[#e8e8e8] flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="h-7 px-3 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white gap-1"
            onClick={() => openForm(null)}
          >
            <Plus className="w-3.5 h-3.5" />新建
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-3 text-xs gap-1 text-[#ff4d4f] border-[#ff4d4f] hover:bg-[#fff1f0]"
            disabled={selectedIds.length === 0}
            onClick={handleDelete}
          >
            <Trash2 className="w-3.5 h-3.5" />删除
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-3 text-xs gap-1">
            <Download className="w-3.5 h-3.5" />导出
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-3 text-xs gap-1">
            <FileText className="w-3.5 h-3.5" />导入
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#bfbfbf]" />
          <input
            value={searchText}
            onChange={e => { setSearchText(e.target.value); setCurrentPage(1) }}
            placeholder="搜索流水号/标题/申请人"
            className="h-7 pl-7 pr-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] w-56 transition-colors"
          />
        </div>
      </div>

      {/* 已选提示 */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-1.5 bg-[#e6f4ff] text-xs text-[#1677ff] border-b border-[#bae0ff] flex-shrink-0">
          已选择 {selectedIds.length} 条记录
        </div>
      )}

      {/* 表格 */}
      <div className="flex-1 overflow-auto">
        <table
          className="w-full text-xs border-collapse"
          style={{ minWidth: COLS.reduce((s, c) => s + c.w, 40) }}
        >
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#fafafa] border-b border-[#e8e8e8]">
              <th className="w-10 px-3 py-2 text-left border-r border-[#f0f0f0]">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="accent-[#1677ff]"
                />
              </th>
              {COLS.map(col => (
                <th
                  key={col.key}
                  style={{ width: col.w, minWidth: col.w }}
                  className="px-3 py-2 text-left font-medium text-[#595959] whitespace-nowrap border-r border-[#f0f0f0] last:border-r-0"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={COLS.length + 1} className="text-center py-16 text-[#bfbfbf]">
                  暂无数据
                </td>
              </tr>
            ) : paged.map((row, idx) => (
              <tr
                key={row.id}
                className={`border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                  selectedIds.includes(row.id)
                    ? "bg-[#e6f4ff]"
                    : idx % 2 === 1 ? "bg-[#fafafa]" : "bg-white"
                } hover:bg-[#f0f7ff]`}
                onClick={() => openForm(row)}
              >
                <td
                  className="px-3 py-2 border-r border-[#f0f0f0]"
                  onClick={e => { e.stopPropagation(); toggleOne(row.id) }}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(row.id)}
                    onChange={() => toggleOne(row.id)}
                    className="accent-[#1677ff]"
                  />
                </td>
                {COLS.map(col => (
                  <td
                    key={col.key}
                    className="px-3 py-2 border-r border-[#f0f0f0] last:border-r-0"
                    style={{ maxWidth: col.w }}
                  >
                    {col.key === "status" ? (
                      <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_COLOR[row.status]}`}>
                        {row.status}
                      </span>
                    ) : col.key === "serialNo" ? (
                      <span className="text-[#1677ff] whitespace-nowrap">{row[col.key]}</span>
                    ) : (
                      <span className="text-[#262626] truncate block" style={{ maxWidth: col.w - 24 }}>
                        {row[col.key] || "-"}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <div className="px-4 py-2 bg-white border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0">
        <span className="text-xs text-[#8c8c8c]">共 {filtered.length} 条</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] disabled:opacity-40 hover:border-[#1677ff] hover:text-[#1677ff] transition-colors"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <span className="text-xs px-2 text-[#595959]">{currentPage} / {totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] disabled:opacity-40 hover:border-[#1677ff] hover:text-[#1677ff] transition-colors"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <PreferRestrictFormDialog
        open={formOpen}
        onOpenChange={open => { setFormOpen(open); if (!open) setEditingRecord(null) }}
        initialData={editingRecord}
        onSave={handleSave}
        onStatusChange={handleStatusChange}
      />
    </div>
  )
}
