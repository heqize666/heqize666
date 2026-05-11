"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { DetailTableRow } from "./create-ecr-dialog"

interface ImpactRow {
  materialCode: string
  productName: string
  productCode: string
  projectNo: string
  machineCount: number
}

interface ImpactAnalysisDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  row: DetailTableRow | null
}

// 根据物料编码生成 mock 影响分析数据
function buildImpactRows(row: DetailTableRow | null): ImpactRow[] {
  if (!row) return []
  const codes = row.materialCode
    ? row.materialCode.split(/[,，\s]+/).filter(Boolean)
    : []
  if (codes.length === 0) {
    return Array.from({ length: 5 }, (_, i) => ({
      materialCode: '',
      productName: '',
      productCode: '',
      projectNo: '',
      machineCount: 0,
    }))
  }
  const productMap: Record<string, { name: string; code: string }> = {
    '1302002373': { name: '光伏逆变器总成', code: 'FP-INV-3000' },
    '1302002374': { name: '配电系统模组',   code: 'FP-PDS-1000' },
    '1302002375': { name: '汇流箱总成',     code: 'FP-CB-500'   },
    '1302002372': { name: '机架结构件组',   code: 'FP-RACK-200' },
    'MAT-001':    { name: '光伏组件支撑系统', code: 'FP-A001'   },
    'MAT-002':    { name: '光伏组件总成',    code: 'FP-B001'    },
  }
  return codes.flatMap((code, ci) => {
    const product = productMap[code] ?? { name: `成品-${code}`, code: `FP-${code}` }
    return [
      { materialCode: code, productName: product.name, productCode: product.code, projectNo: row.projectNo || `OX01${ci + 1}-00101G`, machineCount: row.machineCount || 9 },
      { materialCode: code, productName: product.name, productCode: product.code, projectNo: `OX01${ci + 2}-00201G`, machineCount: 4 },
    ]
  })
}

const PAGE_SIZE = 5

export function ImpactAnalysisDialog({ open, onOpenChange, row }: ImpactAnalysisDialogProps) {
  const impacts = buildImpactRows(row)
  const [page, setPage] = useState(1)

  // 每次弹窗打开重置为第1页
  useEffect(() => {
    if (open) setPage(1)
  }, [open])

  const total = impacts.length
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const pageData = impacts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const emptyRows = Math.max(0, PAGE_SIZE - pageData.length)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0"
        style={{ width: "720px", maxWidth: "92vw", maxHeight: "80vh" }}
      >
        <DialogHeader className="px-5 py-3.5 border-b border-[#e8e8e8] flex-shrink-0">
          <DialogTitle className="text-sm font-semibold text-[#262626]">影响分析</DialogTitle>
        </DialogHeader>

        {/* 物料编码提示 */}
        {row?.materialCode && (
          <div className="px-5 py-2 bg-[#e6f4ff] border-b border-[#91caff] flex-shrink-0">
            <span className="text-xs text-[#1677ff]">
              涉及物料编码：<span className="font-medium">{row.materialCode}</span>
            </span>
          </div>
        )}

        {/* 表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#fafafa]">
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">涉及到物料编码</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">成品名称</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">成品编码</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap">项目号</th>
                <th className="px-3 py-2.5 text-center font-medium text-[#595959] border-b border-[#e8e8e8] whitespace-nowrap w-20">机台数</th>
              </tr>
            </thead>
            <tbody>
              {pageData.map((item, i) => (
                <tr key={i} className="border-b border-[#f0f0f0] hover:bg-[#fafafa] transition-colors">
                  <td className="px-3 py-2.5 text-[#1677ff] font-medium">
                    {item.materialCode || <span className="text-[#d9d9d9]">&mdash;</span>}
                  </td>
                  <td className="px-3 py-2.5 text-[#262626]">
                    {item.productName || <span className="text-[#d9d9d9]">&mdash;</span>}
                  </td>
                  <td className="px-3 py-2.5 text-[#1677ff]">
                    {item.productCode || <span className="text-[#d9d9d9]">&mdash;</span>}
                  </td>
                  <td className="px-3 py-2.5 text-[#262626]">
                    {item.projectNo || <span className="text-[#d9d9d9]">&mdash;</span>}
                  </td>
                  <td className="px-3 py-2.5 text-center text-[#262626]">
                    {item.machineCount || <span className="text-[#d9d9d9]">&mdash;</span>}
                  </td>
                </tr>
              ))}
              {/* 空行填充保持固定高度 */}
              {Array.from({ length: emptyRows }).map((_, i) => (
                <tr key={`empty-${i}`} className="border-b border-[#f0f0f0]">
                  <td className="px-3 py-2.5 text-[#d9d9d9]">&mdash;</td>
                  <td className="px-3 py-2.5 text-[#d9d9d9]">&mdash;</td>
                  <td className="px-3 py-2.5 text-[#d9d9d9]">&mdash;</td>
                  <td className="px-3 py-2.5 text-[#d9d9d9]">&mdash;</td>
                  <td className="px-3 py-2.5 text-center text-[#d9d9d9]">&mdash;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 底部：分页 + 关闭 */}
        <div className="px-5 py-3 border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0">
          {/* 分页信息与控件 */}
          <div className="flex items-center gap-2 text-xs text-[#595959]">
            <span>共 {total} 条</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] bg-white hover:border-[#1677ff] hover:text-[#1677ff] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1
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
            </div>
            <span className="text-[#8c8c8c]">第 {page} / {totalPages} 页</span>
          </div>

          <Button
            size="sm"
            className="h-7 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white"
            onClick={() => onOpenChange(false)}
          >
            关闭
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
