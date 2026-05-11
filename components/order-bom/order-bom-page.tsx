"use client"

import { useState, useMemo } from "react"
import { Plus, Search, RefreshCw, Download, Trash2, Eye, FileText, ChevronLeft, ChevronRight, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useOrderBOMStore } from "@/lib/order-bom-store"
import type { OrderBOMRecord, OrderBOMStatus } from "@/lib/order-bom-types"
import { OrderBOMCreatePage } from "./order-bom-create-page"
import { OrderBOMDetailPanel } from "./order-bom-detail-panel"
// v0-cache-bust: migrated from order-bom-create-dialog to order-bom-create-page

// ─── 状态样式 ──────────────────────────────────────────────────────
const STATUS_STYLE: Record<OrderBOMStatus, { bg: string; text: string; dot: string }> = {
  草稿:   { bg: "bg-[#f5f5f5]",  text: "text-[#8c8c8c]", dot: "bg-[#d9d9d9]" },
  审批中: { bg: "bg-[#e6f4ff]",  text: "text-[#1677ff]", dot: "bg-[#1677ff]" },
  已发布: { bg: "bg-[#f6ffed]",  text: "text-[#52c41a]", dot: "bg-[#52c41a]" },
  已作废: { bg: "bg-[#fff1f0]",  text: "text-[#ff4d4f]", dot: "bg-[#ff4d4f]" },
}

function StatusBadge({ status }: { status: OrderBOMStatus }) {
  const s = STATUS_STYLE[status]
  return (
    <span className={cn("inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium", s.bg, s.text)}>
      <span className={cn("w-1.5 h-1.5 rounded-full inline-block", s.dot)} />
      {status}
    </span>
  )
}

// ─── 查询表单 ──────────────────────────────────────────────────────
interface SearchForm {
  orderNo: string
  projectNo: string
  materialCode: string
  status: OrderBOMStatus | "all"
  dateFrom: string
  dateTo: string
}

const DEFAULT_SEARCH: SearchForm = {
  orderNo: "", projectNo: "", materialCode: "",
  status: "all", dateFrom: "", dateTo: "",
}

// ─── 主组件 ────────────────────────────────────────────────────────
export function OrderBOMPage() {
  const { records, batchDeleteRecords, voidRecord } = useOrderBOMStore()

  const [search, setSearch] = useState<SearchForm>(DEFAULT_SEARCH)
  const [applied, setApplied] = useState<SearchForm>(DEFAULT_SEARCH)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedRecord, setSelectedRecord] = useState<OrderBOMRecord | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 20

  // 筛选
  const filtered = useMemo(() => {
    return records.filter(r => {
      if (applied.orderNo && !r.orderNo.toLowerCase().includes(applied.orderNo.toLowerCase())) return false
      if (applied.projectNo && !r.projectNo.toLowerCase().includes(applied.projectNo.toLowerCase())) return false
      if (applied.materialCode && !r.topMaterialCode.toLowerCase().includes(applied.materialCode.toLowerCase())) return false
      if (applied.status !== "all" && r.status !== applied.status) return false
      if (applied.dateFrom && r.createdAt < applied.dateFrom) return false
      if (applied.dateTo && r.createdAt > applied.dateTo) return false
      return true
    })
  }, [records, applied])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const pageData = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const handleSearch = () => { setApplied({ ...search }); setCurrentPage(1) }
  const handleReset = () => { setSearch(DEFAULT_SEARCH); setApplied(DEFAULT_SEARCH); setCurrentPage(1) }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }
  const toggleAll = () => {
    const pageIds = pageData.map(r => r.id)
    const allSelected = pageIds.every(id => selectedIds.includes(id))
    setSelectedIds(allSelected ? selectedIds.filter(id => !pageIds.includes(id)) : [...new Set([...selectedIds, ...pageIds])])
  }

  const handleBatchDelete = () => {
    if (!selectedIds.length) return
    if (!confirm(`确认删除已选 ${selectedIds.length} 条订单BOM？`)) return
    batchDeleteRecords(selectedIds)
    setSelectedIds([])
    if (selectedRecord && selectedIds.includes(selectedRecord.id)) setSelectedRecord(null)
  }

  // 实时同步选中详情
  const liveSelected = selectedRecord
    ? records.find(r => r.id === selectedRecord.id) ?? selectedRecord
    : null

  const pageIds = pageData.map(r => r.id)
  const allPageSelected = pageIds.length > 0 && pageIds.every(id => selectedIds.includes(id))

  // 新建页签：整页替换为创建向导
  if (showCreate) {
    return <OrderBOMCreatePage onClose={() => setShowCreate(false)} />
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-[#f5f7fa]">
      {/* 查询区 */}
      <div className="bg-white border-b border-[#e8e8e8] px-6 py-4 shrink-0">
        <div className="grid grid-cols-4 gap-x-5 gap-y-3 mb-3">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] text-[#888]">订单号</label>
            <input
              value={search.orderNo}
              onChange={e => setSearch(p => ({ ...p, orderNo: e.target.value }))}
              placeholder="请输入订单号"
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] text-[#888]">项目号</label>
            <input
              value={search.projectNo}
              onChange={e => setSearch(p => ({ ...p, projectNo: e.target.value }))}
              placeholder="请输入项目号"
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] text-[#888]">物料编码</label>
            <input
              value={search.materialCode}
              onChange={e => setSearch(p => ({ ...p, materialCode: e.target.value }))}
              placeholder="请输入顶级物料编码"
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] text-[#888]">发布状态</label>
            <select
              value={search.status}
              onChange={e => setSearch(p => ({ ...p, status: e.target.value as OrderBOMStatus | "all" }))}
              className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] bg-white"
            >
              <option value="all">全部状态</option>
              <option value="草稿">草稿</option>
              <option value="审批中">审批中</option>
              <option value="已发布">已发布</option>
              <option value="已作废">已作废</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] text-[#888]">创建时间（起）</label>
            <input type="date" value={search.dateFrom}
              onChange={e => setSearch(p => ({ ...p, dateFrom: e.target.value }))}
              className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] text-[#888]">创建时间（止）</label>
            <input type="date" value={search.dateTo}
              onChange={e => setSearch(p => ({ ...p, dateTo: e.target.value }))}
              className="h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]" />
          </div>
          <div className="flex items-end gap-2 col-span-2">
            <Button size="sm" className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9]" onClick={handleSearch}>
              <Search className="w-3.5 h-3.5 mr-1" />查询
            </Button>
            <Button variant="outline" size="sm" className="h-8 px-4 text-xs" onClick={handleReset}>
              <RefreshCw className="w-3.5 h-3.5 mr-1" />重置
            </Button>
          </div>
        </div>
      </div>

      {/* 工具栏 */}
      <div className="bg-white border-b border-[#e8e8e8] px-6 py-2.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="h-7 px-3 text-xs bg-[#1677ff] hover:bg-[#0958d9] gap-1"
            onClick={() => setShowCreate(true)}
          >
            <Plus className="w-3.5 h-3.5" />新建订单BOM
          </Button>
          {selectedIds.length > 0 && (
            <>
              <div className="w-px h-4 bg-[#e8e8e8]" />
              <Button
                variant="outline" size="sm"
                className="h-7 px-3 text-xs gap-1 text-[#ff4d4f] border-[#ff4d4f] hover:bg-[#fff1f0]"
                onClick={handleBatchDelete}
              >
                <Trash2 className="w-3.5 h-3.5" />删除（{selectedIds.length}）
              </Button>
              <span className="text-[11px] text-[#8c8c8c]">已选 {selectedIds.length} 项</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#8c8c8c]">共 {filtered.length} 条记录</span>
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
            <Download className="w-3.5 h-3.5" />
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={handleReset}>
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* 主体 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse min-w-[900px]">
            <thead className="sticky top-0 z-10 bg-[#f5f7fa] border-b border-[#e8e8e8]">
              <tr>
                <th className="w-8 px-3 py-2.5 text-left border-r border-[#f0f0f0]">
                  <input type="checkbox" checked={allPageSelected} onChange={toggleAll}
                    className="accent-[#1677ff] cursor-pointer" />
                </th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">订单BOM编号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">项目号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">订单号</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">物料编码</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0]">物料描述</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">产品分类</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">发布状态</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">创建人</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">生成时间</th>
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] whitespace-nowrap">操作</th>
              </tr>
            </thead>
            <tbody>
              {pageData.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center text-[#bfbfbf]">
                    <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p>暂无匹配数据</p>
                  </td>
                </tr>
              ) : pageData.map((row, idx) => {
                const isSelected = selectedIds.includes(row.id)
                const isActive = liveSelected?.id === row.id
                return (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedRecord(row)}
                    className={cn(
                      "border-b border-[#f0f0f0] cursor-pointer transition-colors",
                      isActive ? "bg-[#e6f4ff]" : isSelected ? "bg-[#f0f7ff]" : idx % 2 === 0 ? "bg-white hover:bg-[#f5f7fa]" : "bg-[#fafafa] hover:bg-[#f0f5fa]"
                    )}
                  >
                    <td className="px-3 py-2 border-r border-[#f0f0f0]" onClick={e => { e.stopPropagation(); toggleSelect(row.id) }}>
                      <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(row.id)}
                        className="accent-[#1677ff] cursor-pointer" />
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] font-mono text-[#1677ff] whitespace-nowrap">
                      {row.orderBomNo}
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] font-mono whitespace-nowrap text-[#262626]">
                      {row.projectNo}
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] whitespace-nowrap text-[#595959]">
                      {row.orderNo || <span className="text-[#bbb]">-</span>}
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] font-mono text-[#262626] whitespace-nowrap">
                      {row.topMaterialCode}
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] max-w-[180px]">
                      <span className="truncate block" title={row.topMaterialName}>{row.topMaterialName}</span>
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] whitespace-nowrap text-[#595959]">
                      {row.categoryName}
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0]">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] whitespace-nowrap text-[#595959]">
                      {row.createdBy}
                    </td>
                    <td className="px-3 py-2 border-r border-[#f0f0f0] whitespace-nowrap text-[#8c8c8c]">
                      {row.createdAt}
                    </td>
                    <td className="px-3 py-2 text-center" onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => setSelectedRecord(row)}
                        className="inline-flex items-center gap-1 text-[#1677ff] hover:underline text-xs"
                      >
                        <Eye className="w-3 h-3" />查看
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {/* 分页 */}
          <div className="flex items-center justify-between px-6 py-3 bg-white border-t border-[#e8e8e8]">
            <span className="text-xs text-[#8c8c8c]">
              共 {filtered.length} 条，第 {currentPage} / {totalPages} 页
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(p => p - 1)}
                className="h-7 w-7 flex items-center justify-center border border-[#d9d9d9] rounded text-xs disabled:opacity-40 hover:border-[#1677ff] hover:text-[#1677ff] transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const page = Math.max(1, Math.min(currentPage - 2, totalPages - 4)) + i
                return (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={cn(
                      "h-7 w-7 flex items-center justify-center border rounded text-xs transition-colors",
                      page === currentPage
                        ? "bg-[#1677ff] border-[#1677ff] text-white"
                        : "border-[#d9d9d9] hover:border-[#1677ff] hover:text-[#1677ff]"
                    )}
                  >
                    {page}
                  </button>
                )
              })}
              <button
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
                className="h-7 w-7 flex items-center justify-center border border-[#d9d9d9] rounded text-xs disabled:opacity-40 hover:border-[#1677ff] hover:text-[#1677ff] transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* 详情侧面板 */}
        {liveSelected && (
          <OrderBOMDetailPanel
            record={liveSelected}
            onClose={() => setSelectedRecord(null)}
          />
        )}
      </div>


    </div>
  )
}
