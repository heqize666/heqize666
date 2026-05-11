"use client"

import { useState, useMemo } from "react"
import {
  Clock, Search, ChevronDown, ChevronRight, X,
  ArrowRight, Filter, RotateCcw,
} from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SubstituteHistRecord } from "./substitute-material-page"

// ── 常量 ──────────────────────────────────────────────────────────

const CHG_TYPE_COLOR: Record<"新增" | "修改" | "停用", { bg: string; text: string; dot: string }> = {
  新增: { bg: "bg-[#f6ffed]", text: "text-[#52c41a]", dot: "bg-[#52c41a]" },
  修改: { bg: "bg-[#e6f4ff]", text: "text-[#1677ff]", dot: "bg-[#1677ff]" },
  停用: { bg: "bg-[#fff1f0]", text: "text-[#ff4d4f]", dot: "bg-[#ff4d4f]" },
}

// ── 分组工具 ──────────────────────────────────────────────────────

interface HistGroup {
  chgId: string
  chgTime: string
  chgUser: string
  chgRemark: string
  chgType: "新增" | "修改" | "停用"
  matnrOri: string
  werks: string
  pspid: string
  rows: SubstituteHistRecord[]
}

function groupByChgId(records: SubstituteHistRecord[]): HistGroup[] {
  const map = new Map<string, HistGroup>()
  for (const r of records) {
    if (!map.has(r.chgId)) {
      map.set(r.chgId, {
        chgId: r.chgId,
        chgTime: r.chgTime,
        chgUser: r.chgUser,
        chgRemark: r.chgRemark,
        chgType: r.chgType,
        matnrOri: r.matnrOri,
        werks: r.werks,
        pspid: r.pspid,
        rows: [],
      })
    }
    map.get(r.chgId)!.rows.push(r)
  }
  // 按时间倒序
  return Array.from(map.values()).sort((a, b) => b.chgTime.localeCompare(a.chgTime))
}

// ── 单条变更明细行 ────────────────────────────────────────────────

function FieldDiffRow({ row }: { row: SubstituteHistRecord }) {
  const isAdd = row.chgType === "新增" && !row.valueOld
  const isDel = row.chgType === "停用"

  return (
    <tr className="border-b border-[#f5f5f5] hover:bg-[#fafafa] transition-colors">
      <td className="px-3 py-2 text-[#595959] whitespace-nowrap w-28">
        {row.fieldLabel}
        <div className="text-[10px] text-[#bfbfbf] font-mono">{row.fieldName}</div>
      </td>
      <td className="px-3 py-2 font-mono text-[10px] text-[#bfbfbf] whitespace-nowrap w-32">
        {row.matnrSub || "-"}
      </td>
      <td className="px-3 py-2 w-36">
        {isAdd ? (
          <span className="text-[11px] text-[#bfbfbf] italic">（新增，无旧值）</span>
        ) : row.valueOld ? (
          <span className="inline-block px-2 py-0.5 rounded bg-[#fff1f0] text-[#ff4d4f] text-[11px] font-mono line-through decoration-[#ff7875]">
            {row.valueOld}
          </span>
        ) : (
          <span className="text-[#bfbfbf] text-[11px]">-</span>
        )}
      </td>
      <td className="px-2 py-2 w-6 text-center">
        {!isAdd && row.valueOld && (
          <ArrowRight className="w-3 h-3 text-[#bfbfbf] mx-auto" />
        )}
      </td>
      <td className="px-3 py-2 w-36">
        {isDel ? (
          <span className="inline-block px-2 py-0.5 rounded bg-[#f5f5f5] text-[#8c8c8c] text-[11px] font-mono">
            {row.valueOld}
          </span>
        ) : row.valueNew ? (
          <span className="inline-block px-2 py-0.5 rounded bg-[#f6ffed] text-[#389e0d] text-[11px] font-mono">
            {row.valueNew}
          </span>
        ) : (
          <span className="text-[#bfbfbf] text-[11px]">-</span>
        )}
      </td>
      <td className="px-3 py-2 w-16">
        <span className={cn(
          "px-1.5 py-0.5 rounded text-[10px] font-medium",
          CHG_TYPE_COLOR[row.chgType].bg,
          CHG_TYPE_COLOR[row.chgType].text
        )}>
          {row.chgType}
        </span>
      </td>
    </tr>
  )
}

// ── 变更组卡片 ────────────────────────────────────────────────────

function HistGroupCard({ group, defaultOpen }: { group: HistGroup; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? true)
  const meta = CHG_TYPE_COLOR[group.chgType]

  return (
    <div className="border border-[#e8e8e8] rounded-lg overflow-hidden bg-white">
      {/* 分组头部 */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-start gap-3 px-4 py-3 hover:bg-[#fafafa] transition-colors text-left"
      >
        {/* 时间轴圆点 */}
        <div className="flex flex-col items-center pt-0.5 shrink-0">
          <div className={cn("w-2.5 h-2.5 rounded-full shrink-0", meta.dot)} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs text-[#1677ff] font-medium">{group.chgId}</span>
            <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium", meta.bg, meta.text)}>
              {group.chgType}
            </span>
            <span className="text-[11px] text-[#8c8c8c]">
              主物料：<span className="font-mono text-[#262626]">{group.matnrOri}</span>
            </span>
            {group.werks && (
              <span className="text-[11px] text-[#8c8c8c]">
                工厂：<span className="text-[#262626]">{group.werks}</span>
              </span>
            )}
            {group.pspid && (
              <span className="text-[11px] text-[#8c8c8c]">
                WBS：<span className="font-mono text-[#fa8c16]">{group.pspid}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="flex items-center gap-1 text-[11px] text-[#8c8c8c]">
              <Clock className="w-3 h-3" />{group.chgTime}
            </span>
            <span className="text-[11px] text-[#8c8c8c]">
              操作人：<span className="text-[#262626]">{group.chgUser}</span>
            </span>
            <span className="text-[11px] text-[#595959] flex-1 truncate">
              变更原因：{group.chgRemark || "-"}
            </span>
            <span className="text-[11px] text-[#bfbfbf] shrink-0">共 {group.rows.length} 项变更</span>
          </div>
        </div>

        <div className="shrink-0 text-[#bfbfbf] pt-0.5">
          {open
            ? <ChevronDown className="w-4 h-4" />
            : <ChevronRight className="w-4 h-4" />
          }
        </div>
      </button>

      {/* 变更明细 */}
      {open && (
        <div className="border-t border-[#f0f0f0]">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#fafafa] border-b border-[#f0f0f0]">
                <th className="px-3 py-2 text-left font-medium text-[#595959] whitespace-nowrap">变更字段</th>
                <th className="px-3 py-2 text-left font-medium text-[#595959] whitespace-nowrap">替代料编码</th>
                <th className="px-3 py-2 text-left font-medium text-[#595959] whitespace-nowrap">修改前值</th>
                <th className="px-2 py-2" />
                <th className="px-3 py-2 text-left font-medium text-[#595959] whitespace-nowrap">修改后值</th>
                <th className="px-3 py-2 text-left font-medium text-[#595959] whitespace-nowrap">变更类型</th>
              </tr>
            </thead>
            <tbody>
              {group.rows.map(row => (
                <FieldDiffRow key={row.id} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ── 业务规则说明面板 ──────────────────────────────────────────────

function BusinessRulesPanel() {
  return (
    <div className="bg-[#fffbe6] border border-[#ffe58f] rounded-lg px-4 py-3">
      <div className="flex items-center gap-1.5 mb-2">
        <Filter className="w-3.5 h-3.5 text-[#fa8c16]" />
        <span className="text-xs font-semibold text-[#ad6800]">核心业务规则（ZMM_MAT_SUBST_HIST）</span>
      </div>
      <ol className="space-y-1">
        {[
          "维度优先级：组织 › 工厂 › 项目替代 › 全局替代",
          "项目替代：WBS 有值，仅当前项目生效",
          "全局替代：WBS 为空，当前组织 + 工厂通用",
          "修改逻辑：禁止物理删除，修改生成新版本，旧版本失效留痕",
          "生效条件：组织 + 工厂匹配 + 状态激活 + 日期区间有效",
        ].map((rule, i) => (
          <li key={i} className="flex items-start gap-1.5 text-[11px] text-[#595959]">
            <span className="shrink-0 w-4 h-4 flex items-center justify-center rounded-full bg-[#fa8c16] text-white text-[10px] font-bold mt-0.5">
              {i + 1}
            </span>
            {rule}
          </li>
        ))}
      </ol>
    </div>
  )
}

// ── 主弹窗 ────────────────────────────────────────────────────────

interface SubstituteHistoryDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  records: SubstituteHistRecord[]
  /** 若从某条记录打开，预筛选该原料 */
  initialMatnrOri?: string
}

export function SubstituteHistoryDialog({
  open, onOpenChange, records, initialMatnrOri,
}: SubstituteHistoryDialogProps) {
  const [search, setSearch] = useState(initialMatnrOri ?? "")
  const [filterType, setFilterType] = useState<"新增" | "修改" | "停用" | "all">("all")
  const [filterDateFrom, setFilterDateFrom] = useState("")
  const [filterDateTo, setFilterDateTo] = useState("")

  const handleReset = () => {
    setSearch("")
    setFilterType("all")
    setFilterDateFrom("")
    setFilterDateTo("")
  }

  const filtered = useMemo(() => {
    return records.filter(r => {
      const kw = search.toLowerCase()
      const matchKw = !kw
        || r.matnrOri.toLowerCase().includes(kw)
        || r.matnrSub.toLowerCase().includes(kw)
        || r.chgId.toLowerCase().includes(kw)
        || r.chgUser.toLowerCase().includes(kw)
        || r.chgRemark.toLowerCase().includes(kw)
      const matchType = filterType === "all" || r.chgType === filterType
      const matchFrom = !filterDateFrom || r.chgTime >= filterDateFrom
      const matchTo = !filterDateTo || r.chgTime <= filterDateTo + " 99:99"
      return matchKw && matchType && matchFrom && matchTo
    })
  }, [records, search, filterType, filterDateFrom, filterDateTo])

  const groups = useMemo(() => groupByChgId(filtered), [filtered])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0 !rounded-xl"
        style={{ width: "min(900px, 96vw)", maxHeight: "90vh" }}
      >
        {/* 标题栏 */}
        <DialogHeader className="px-5 py-3.5 border-b border-[#e8e8e8] flex-shrink-0 bg-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#1677ff]" />
              <DialogTitle className="text-sm font-semibold text-[#262626]">
                变更历史记录
              </DialogTitle>
              <span className="text-[11px] text-[#8c8c8c] font-normal font-mono">ZMM_MAT_SUBST_HIST</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#8c8c8c] bg-[#f5f5f5] px-2 py-0.5 rounded">
                共 {groups.length} 组 / {filtered.length} 条变更
              </span>
            </div>
          </div>
        </DialogHeader>

        {/* 筛选栏 */}
        <div className="px-5 py-3 border-b border-[#f0f0f0] bg-[#fafafa] flex-shrink-0">
          <div className="flex items-center gap-2 flex-wrap">
            {/* 关键字搜索 */}
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-[#bfbfbf]" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="搜索主物料编码、替代料编码、变更流水号、操作人..."
                className="h-7 pl-8 pr-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] w-full transition-colors bg-white"
              />
            </div>

            {/* 变更类型 */}
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value as typeof filterType)}
              className="h-7 px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] bg-white min-w-24"
            >
              <option value="all">全部变更类型</option>
              <option value="新增">新增</option>
              <option value="修改">修改</option>
              <option value="停用">停用</option>
            </select>

            {/* 日期范围 */}
            <div className="flex items-center gap-1.5 text-xs text-[#8c8c8c]">
              <span className="shrink-0">操作时间</span>
              <input
                type="date"
                value={filterDateFrom}
                onChange={e => setFilterDateFrom(e.target.value)}
                className="h-7 px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] bg-white"
              />
              <span>至</span>
              <input
                type="date"
                value={filterDateTo}
                onChange={e => setFilterDateTo(e.target.value)}
                className="h-7 px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] bg-white"
              />
            </div>

            <Button
              variant="outline" size="sm"
              className="h-7 px-3 text-xs gap-1 shrink-0"
              onClick={handleReset}
            >
              <RotateCcw className="w-3 h-3" />重置
            </Button>
          </div>
        </div>

        {/* 主体 */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-[#f5f5f5]">

          {/* 业务规则 */}
          <BusinessRulesPanel />

          {/* 分隔标题 */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#595959]">变更记录（按变更流水号分组）</span>
            <div className="flex-1 h-px bg-[#e8e8e8]" />
          </div>

          {/* 变更组列表 */}
          {groups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Clock className="w-10 h-10 text-[#d9d9d9]" />
              <p className="text-sm text-[#bfbfbf]">暂无符合条件的变更记录</p>
            </div>
          ) : (
            <div className="space-y-2">
              {groups.map((g, idx) => (
                <HistGroupCard key={g.chgId} group={g} defaultOpen={idx === 0} />
              ))}
            </div>
          )}
        </div>

        {/* 底部 */}
        <div className="px-5 py-3 border-t border-[#e8e8e8] bg-white flex-shrink-0 flex items-center justify-between">
          <p className="text-[11px] text-[#8c8c8c]">
            数据来源：ZMM_MAT_SUBST_HIST · 禁止物理删除，修改生成新版本留痕
          </p>
          <Button variant="outline" size="sm" className="h-7 px-4 text-xs" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
