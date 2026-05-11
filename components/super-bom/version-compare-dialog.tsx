"use client"

import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { SuperBOMRecord, BOMChildItem } from "@/lib/super-bom-types"

type DiffStatus = "新增" | "删除" | "变更" | "相同"

interface DiffRow {
  status: DiffStatus
  leftItem?: BOMChildItem
  rightItem?: BOMChildItem
  field?: string
}

function flattenItems(items: BOMChildItem[], depth = 0): Array<BOMChildItem & { depth: number }> {
  const result: Array<BOMChildItem & { depth: number }> = []
  for (const item of items) {
    result.push({ ...item, depth })
    if (item.subItems?.length) {
      result.push(...flattenItems(item.subItems, depth + 1))
    }
  }
  return result
}

function computeDiff(
  leftItems: BOMChildItem[],
  rightItems: BOMChildItem[]
): DiffRow[] {
  const leftFlat = flattenItems(leftItems)
  const rightFlat = flattenItems(rightItems)

  const leftMap = new Map(leftFlat.map(i => [i.materialCode, i]))
  const rightMap = new Map(rightFlat.map(i => [i.materialCode, i]))

  const rows: DiffRow[] = []
  const allCodes = new Set([...leftMap.keys(), ...rightMap.keys()])

  allCodes.forEach(code => {
    const l = leftMap.get(code)
    const r = rightMap.get(code)
    if (!l) {
      rows.push({ status: "新增", rightItem: r })
    } else if (!r) {
      rows.push({ status: "删除", leftItem: l })
    } else {
      // 检查是否有变化
      const changed =
        l.quantity !== r.quantity ||
        l.unit !== r.unit ||
        l.configAttr !== r.configAttr ||
        l.ratio !== r.ratio
      rows.push({ status: changed ? "变更" : "相同", leftItem: l, rightItem: r })
    }
  })

  return rows
}

const DIFF_STYLE: Record<DiffStatus, string> = {
  新增: "bg-[#f6ffed]",
  删除: "bg-[#fff0f0]",
  变更: "bg-[#fffbe6]",
  相同: "",
}
const DIFF_BADGE: Record<DiffStatus, string> = {
  新增: "bg-[#f6ffed] text-green-600 border-green-200",
  删除: "bg-[#fff0f0] text-red-500 border-red-200",
  变更: "bg-[#fffbe6] text-yellow-600 border-yellow-200",
  相同: "bg-[#f5f5f5] text-[#888] border-[#d9d9d9]",
}

function ValCell({ left, right }: { left?: string | number; right?: string | number }) {
  const changed = left !== right && left !== undefined && right !== undefined
  return (
    <div className="flex flex-col gap-0.5">
      {left !== undefined && (
        <span className={cn("text-xs", changed ? "line-through text-red-400" : "text-[#333]")}>
          {left}
        </span>
      )}
      {right !== undefined && left !== right && (
        <span className="text-xs text-green-600 font-medium">{right}</span>
      )}
    </div>
  )
}

interface VersionCompareDialogProps {
  open: boolean
  onClose: () => void
  record: SuperBOMRecord
}

export function VersionCompareDialog({ open, onClose, record }: VersionCompareDialogProps) {
  const versionOptions = record.versions.map(v => v.version)

  const [leftVer, setLeftVer] = useState(versionOptions[0] ?? "")
  const [rightVer, setRightVer] = useState(versionOptions[versionOptions.length - 1] ?? "")
  const [showOnlyDiff, setShowOnlyDiff] = useState(false)

  const leftBOM = record.versions.find(v => v.version === leftVer)?.bomItems ?? []
  const rightBOM = record.versions.find(v => v.version === rightVer)?.bomItems ?? []

  const diffRows = useMemo(() => computeDiff(leftBOM, rightBOM), [leftVer, rightVer, leftBOM, rightBOM])
  const filtered = showOnlyDiff ? diffRows.filter(r => r.status !== "相同") : diffRows

  const stats = {
    新增: diffRows.filter(r => r.status === "新增").length,
    删除: diffRows.filter(r => r.status === "删除").length,
    变更: diffRows.filter(r => r.status === "变更").length,
    相同: diffRows.filter(r => r.status === "相同").length,
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-5 py-4 border-b border-[#e5e9ef]">
          <DialogTitle className="text-[15px]">BOM版本对比 — {record.productName}</DialogTitle>
        </DialogHeader>

        {/* 版本选择 */}
        <div className="px-5 py-3 border-b border-[#f0f0f0] bg-[#fafafa] flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666]">基础版本：</span>
            <Select value={leftVer} onValueChange={setLeftVer}>
              <SelectTrigger className="h-8 w-28 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {versionOptions.map(v => (
                  <SelectItem key={v} value={v} className="text-xs">{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <span className="text-[#ccc] text-lg">→</span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#666]">对比版本：</span>
            <Select value={rightVer} onValueChange={setRightVer}>
              <SelectTrigger className="h-8 w-28 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {versionOptions.map(v => (
                  <SelectItem key={v} value={v} className="text-xs">{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 差异统计 */}
          <div className="ml-4 flex items-center gap-2">
            {(["新增", "变更", "删除"] as DiffStatus[]).map(s => (
              <span key={s} className={cn(
                "inline-block px-2 py-0.5 rounded border text-[11px]",
                DIFF_BADGE[s]
              )}>
                {s} {stats[s]}
              </span>
            ))}
          </div>

          <label className="ml-auto flex items-center gap-1.5 text-xs text-[#555] cursor-pointer">
            <input
              type="checkbox"
              checked={showOnlyDiff}
              onChange={e => setShowOnlyDiff(e.target.checked)}
              className="accent-[#4a90d9]"
            />
            只显示差异行
          </label>
        </div>

        {/* 对比表格 */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs border-collapse min-w-[900px]">
            <thead className="sticky top-0 z-10 bg-[#f5f7fa] border-b border-[#e5e9ef]">
              <tr>
                <th className="px-3 py-2.5 text-left font-medium text-[#555] w-16">状态</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#555] w-36">物料编码</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#555]">物料名称</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#555] w-20 text-center">用量</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#555] w-16 text-center">单位</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#555] w-20">配置属性</th>
                <th className="px-3 py-2.5 text-left font-medium text-[#555] w-16 text-center">比例</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-[#bbb]">两个版本完全一致，无差异</td>
                </tr>
              )}
              {filtered.map((row, idx) => {
                const item = row.rightItem ?? row.leftItem
                const isNew = row.status === "新增"
                const isDel = row.status === "删除"
                return (
                  <tr key={idx} className={cn("border-b border-[#f0f0f0]", DIFF_STYLE[row.status])}>
                    <td className="px-3 py-2">
                      <span className={cn(
                        "inline-block px-1.5 py-0.5 rounded border text-[10px] font-medium",
                        DIFF_BADGE[row.status]
                      )}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-[#4a90d9]">{item?.materialCode}</td>
                    <td className="px-3 py-2 text-[#333]">{item?.materialName}</td>
                    <td className="px-3 py-2 text-center">
                      {row.status === "变更" ? (
                        <ValCell left={row.leftItem?.quantity} right={row.rightItem?.quantity} />
                      ) : (
                        <span>{item?.quantity}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center text-[#666]">{item?.unit}</td>
                    <td className="px-3 py-2">
                      {row.status === "变更" ? (
                        <ValCell left={row.leftItem?.configAttr} right={row.rightItem?.configAttr} />
                      ) : (
                        <span className="text-[#555]">{item?.configAttr}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center text-[#4a90d9]">
                      {item?.ratio !== undefined ? `${item.ratio}%` : "—"}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-[#e5e9ef] bg-[#fafafa] flex justify-end">
          <button
            className="text-xs text-[#4a90d9] hover:underline mr-4"
            onClick={() => {
              alert("导出功能：将对比报告导出为 Excel / PDF（演示）")
            }}
          >
            导出对比报告
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs text-[#555] border border-[#dce0e8] rounded hover:bg-[#f5f5f5]"
          >
            关闭
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
