"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { ChangeRequest } from "@/lib/change-types"

interface EcrDetailTableDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: ChangeRequest | null
}

const PAGE_SIZE = 8

const COLUMNS = [
  { key: "projectNo",        label: "项目号" },
  { key: "issueNo",          label: "问题编号",   blue: true },
  { key: "issueName",        label: "问题名称" },
  { key: "baseName",         label: "基地名称" },
  { key: "machineType",      label: "机型" },
  { key: "machineCount",     label: "机台数量" },
  { key: "position",         label: "部位" },
  { key: "module",           label: "模块" },
  { key: "materialCode",     label: "涉及到的物料编码", blue: true },
  { key: "changeReqType",    label: "变更需求类型" },
  { key: "infoSource",       label: "变更需求信息来源" },
  { key: "feedbackDept",     label: "客户反馈人员所属部门" },
  { key: "feedbackPosition", label: "客户反馈人员职务" },
  { key: "feedbackPerson",   label: "客户反馈人员" },
  { key: "issueImpact",      label: "问题描述影响" },
  { key: "urgency",          label: "紧急程度" },
  { key: "attachment",       label: "附图" },
  { key: "closeDeadline",    label: "要求关闭时间" },
] as const

export function EcrDetailTableDialog({ open, onOpenChange, item }: EcrDetailTableDialogProps) {
  const [page, setPage] = useState(1)

  const rows = item?.detailTable ?? []
  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const emptyCount = Math.max(0, PAGE_SIZE - pageRows.length)

  // 关闭时重置到第1页
  const handleOpenChange = (v: boolean) => {
    if (!v) setPage(1)
    onOpenChange(v)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0"
        style={{ width: "92vw", maxWidth: "1200px", height: "600px", maxHeight: "88vh" }}
      >
        <DialogHeader className="px-5 py-3.5 border-b border-[#e8e8e8] flex-shrink-0">
          <div className="flex items-center gap-3">
            <DialogTitle className="text-sm font-semibold text-[#262626]">查看附表</DialogTitle>
            {item?.changeNo && (
              <span className="text-xs text-[#1677ff] font-medium bg-[#e6f4ff] px-2 py-0.5 rounded">
                {item.changeNo}
              </span>
            )}
            {item?.title && (
              <span className="text-xs text-[#8c8c8c] truncate max-w-xs">{item.title}</span>
            )}
          </div>
        </DialogHeader>

        {/* 表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse min-w-max">
            <thead className="sticky top-0 z-10 bg-[#fafafa]">
              <tr>
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap w-10">#</th>
                {COLUMNS.map(col => (
                  <th
                    key={col.key}
                    className="px-3 py-2.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap"
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-[#f0f0f0] hover:bg-[#f7fbff] transition-colors"
                >
                  <td className="px-3 py-2.5 text-center text-[#8c8c8c]">
                    {(page - 1) * PAGE_SIZE + i + 1}
                  </td>
                  {COLUMNS.map(col => {
                    const val = (row as Record<string, unknown>)[col.key]
                    const text = val != null && val !== '' ? String(val) : '-'
                    return (
                      <td
                        key={col.key}
                        className={`px-3 py-2.5 whitespace-nowrap ${
                          'blue' in col && col.blue && text !== '-'
                            ? 'text-[#1677ff] font-medium'
                            : 'text-[#262626]'
                        }`}
                      >
                        {text}
                      </td>
                    )
                  })}
                </tr>
              ))}
              {/* 空行保持固定高度 */}
              {Array.from({ length: emptyCount }).map((_, i) => (
                <tr key={`empty-${i}`} className="border-b border-[#f0f0f0]">
                  <td className="px-3 py-2.5 text-center text-[#d9d9d9]">&mdash;</td>
                  {COLUMNS.map(col => (
                    <td key={col.key} className="px-3 py-2.5 text-[#d9d9d9]">&mdash;</td>
                  ))}
                </tr>
              ))}
              {/* 无数据 */}
              {total === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="py-10 text-center text-[#999] text-sm">
                    该ECR暂无附表数据
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* 底部：分页 + 关闭 */}
        <div className="px-5 py-3 border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#595959]">
            <span>共 {total} 条</span>
            {totalPages > 1 && (
              <>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] bg-white hover:border-[#1677ff] hover:text-[#1677ff] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const p = idx + 1
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`h-6 min-w-6 px-1.5 flex items-center justify-center rounded border text-xs transition-colors ${
                        page === p
                          ? "border-[#1677ff] bg-[#1677ff] text-white"
                          : "border-[#d9d9d9] bg-white text-[#262626] hover:border-[#1677ff] hover:text-[#1677ff]"
                      }`}
                    >
                      {p}
                    </button>
                  )
                })}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] bg-white hover:border-[#1677ff] hover:text-[#1677ff] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <span className="text-[#8c8c8c]">第 {page} / {totalPages} 页</span>
              </>
            )}
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-5 text-xs"
            onClick={() => handleOpenChange(false)}
          >
            关闭
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
