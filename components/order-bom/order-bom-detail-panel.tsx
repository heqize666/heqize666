"use client"

import { useState } from "react"
import { X, ChevronRight, GitBranch, List, ClipboardList } from "lucide-react"
import { cn } from "@/lib/utils"
import type { OrderBOMRecord, OrderBOMItem } from "@/lib/order-bom-types"

type TabKey = "info" | "bom" | "selection"

const STATUS_STYLE: Record<string, { bg: string; text: string }> = {
  草稿:   { bg: "bg-[#f5f5f5]",  text: "text-[#8c8c8c]" },
  审批中: { bg: "bg-[#e6f4ff]",  text: "text-[#1677ff]" },
  已发布: { bg: "bg-[#f6ffed]",  text: "text-[#52c41a]" },
  已作废: { bg: "bg-[#fff1f0]",  text: "text-[#ff4d4f]" },
}

interface Props {
  record: OrderBOMRecord
  onClose: () => void
}

function BOMTree({ items }: { items: OrderBOMItem[] }) {
  if (!items.length) return <p className="text-xs text-[#bbb] py-4 text-center">暂无BOM结构数据</p>

  const roots = items.filter(i => i.parentId === null)
  
  function Node({ item, depth }: { item: OrderBOMItem; depth: number }) {
    const [open, setOpen] = useState(true)
    const children = items.filter(i => i.parentId === item.id)
    return (
      <div>
        <div
          className={cn(
            "flex items-center gap-1.5 py-1.5 hover:bg-[#f5f7fa] rounded px-1 cursor-pointer text-xs",
            depth === 0 && "font-medium"
          )}
          style={{ paddingLeft: `${8 + depth * 20}px` }}
          onClick={() => children.length > 0 && setOpen(o => !o)}
        >
          {children.length > 0 ? (
            <ChevronRight className={cn("w-3.5 h-3.5 text-[#999] shrink-0 transition-transform", open && "rotate-90")} />
          ) : (
            <span className="w-3.5 h-3.5 shrink-0 flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-[#d9d9d9]" />
            </span>
          )}
          <span className="font-mono text-[#1677ff] shrink-0">{item.materialCode}</span>
          <span className="text-[#262626] flex-1 truncate">{item.materialName}</span>
          <span className={cn(
            "shrink-0 text-[10px] px-1.5 py-0.5 rounded",
            item.source === "选配" ? "bg-[#fff7e6] text-[#d46b08]" : "bg-[#f5f5f5] text-[#8c8c8c]"
          )}>
            {item.source}
          </span>
          <span className="shrink-0 text-[#8c8c8c] ml-1">{item.qty}{item.unit}</span>
        </div>
        {open && children.map(c => <Node key={c.id} item={c} depth={depth + 1} />)}
      </div>
    )
  }

  return (
    <div className="text-xs">
      {roots.map(r => <Node key={r.id} item={r} depth={0} />)}
    </div>
  )
}

export function OrderBOMDetailPanel({ record, onClose }: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>("info")
  const statusStyle = STATUS_STYLE[record.status] ?? { bg: "bg-[#f5f5f5]", text: "text-[#555]" }

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    { key: "info",      label: "基本信息", icon: <ClipboardList className="w-3.5 h-3.5" /> },
    { key: "bom",       label: "BOM结构",  icon: <GitBranch className="w-3.5 h-3.5" /> },
    { key: "selection", label: "选配记录", icon: <List className="w-3.5 h-3.5" /> },
  ]

  return (
    <div className="w-80 shrink-0 border-l border-[#e8e8e8] bg-white flex flex-col overflow-hidden">
      {/* 头部 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e8e8e8] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs text-[#1677ff] truncate">{record.orderBomNo}</span>
          <span className={cn("text-[10px] px-1.5 py-0.5 rounded font-medium", statusStyle.bg, statusStyle.text)}>
            {record.status}
          </span>
        </div>
        <button onClick={onClose} className="text-[#8c8c8c] hover:text-[#262626] shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab */}
      <div className="flex border-b border-[#e8e8e8] shrink-0">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1 py-2 text-xs transition-colors border-b-2",
              activeTab === t.key
                ? "border-[#1677ff] text-[#1677ff]"
                : "border-transparent text-[#8c8c8c] hover:text-[#262626]"
            )}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* 内容 */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {activeTab === "info" && (
          <div className="space-y-3">
            {[
              { label: "订单BOM编号", value: record.orderBomNo },
              { label: "项目号", value: record.projectNo },
              { label: "订单号", value: record.orderNo || "-" },
              { label: "超级BOM", value: record.superBomName },
              { label: "产品分类", value: record.categoryName },
              { label: "顶级物料编码", value: record.topMaterialCode },
              { label: "顶级物料名称", value: record.topMaterialName },
              { label: "事业部", value: record.businessUnit },
              { label: "创建人", value: record.createdBy },
              { label: "创建时间", value: record.createdAt },
              { label: "审批人", value: record.approvedBy || "-" },
              { label: "审批时间", value: record.approvedAt || "-" },
            ].map(({ label, value }) => (
              <div key={label} className="flex gap-2">
                <span className="text-xs text-[#8c8c8c] w-24 shrink-0">{label}</span>
                <span className="text-xs text-[#262626] flex-1 break-all">{value}</span>
              </div>
            ))}
            {record.remark && (
              <div className="flex gap-2">
                <span className="text-xs text-[#8c8c8c] w-24 shrink-0">备注</span>
                <span className="text-xs text-[#595959] flex-1">{record.remark}</span>
              </div>
            )}
          </div>
        )}

        {activeTab === "bom" && (
          <BOMTree items={record.bomItems} />
        )}

        {activeTab === "selection" && (
          <div>
            {record.featureSelections.length === 0 ? (
              <p className="text-xs text-[#bbb] py-4 text-center">暂无选配记录</p>
            ) : (
              <div className="space-y-2">
                {record.featureSelections.map((sel, idx) => (
                  <div key={idx} className="bg-[#f8fafc] rounded border border-[#e8ecf0] p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#262626]">{sel.featureName}</span>
                      <span className="text-[10px] text-[#8c8c8c] font-mono">{sel.featureCode}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-[#8c8c8c]">选配物料</span>
                      <span className="text-xs font-mono text-[#1677ff]">{sel.selectedItemCode}</span>
                      <span className="text-xs text-[#262626] flex-1 truncate">{sel.selectedItemName}</span>
                    </div>
                    {sel.selectedItemSpec && (
                      <div className="text-[10px] text-[#8c8c8c]">{sel.selectedItemSpec}</div>
                    )}
                    <div className="text-[10px] text-[#8c8c8c]">
                      用量：{sel.qty} {sel.unit}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
