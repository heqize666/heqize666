"use client"

import React, { useState, useMemo } from "react"
import {
  ChevronLeft, CheckCircle2, Circle, AlertTriangle, Ban, Info,
  ChevronRight, PackageCheck, LayoutGrid, List, Zap, Sparkles,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SuperBOMRecord, BOMChildItem, AttributeConstraint, ConfigConstraint } from "@/lib/super-bom-types"

// ── 类型 ────────────────────────────────────────────────────────────────────
interface ConfigurePageProps {
  record: SuperBOMRecord
  onBack: () => void
  onFinish: (selections: Record<string, string>) => void
}

type SelectionMap = Record<string, string>  // featureId -> subItemId
type ViewMode = "guided" | "matrix" | "list"

// ── 约束引擎（属性约束） ────────────────────────────────────────────────────
function computeConstraints(
  constraints: AttributeConstraint[],
  selections: SelectionMap,
  bomItems: BOMChildItem[],
): Map<string, "allowed" | "blocked" | "normal"> {
  const result = new Map<string, "allowed" | "blocked" | "normal">()
  const subItemMap = new Map<string, BOMChildItem>()
  const featureMap = new Map<string, BOMChildItem>()
  for (const item of bomItems) {
    if (item.materialAttr === "特征类" && item.subItems) {
      featureMap.set(item.id, item)
      for (const sub of item.subItems) {
        subItemMap.set(sub.id, sub)
        result.set(sub.id, "normal")
      }
    }
  }
  for (const rule of constraints) {
    if (!rule.isActive) continue
    const conditionsMet = rule.conditions.map(cond => {
      const selectedId = selections[cond.featureId]
      if (!selectedId) return false
      const selectedSub = subItemMap.get(selectedId)
      if (!selectedSub) return false
      return (selectedSub.attributes ?? []).some(a => a.key === cond.attrKey && a.value === cond.attrValue)
    })
    const triggered = rule.conditionLogic === "AND" ? conditionsMet.every(Boolean) : conditionsMet.some(Boolean)
    if (!triggered) continue
    for (const tgt of rule.targets) {
      const featureItem = featureMap.get(tgt.featureId)
      if (!featureItem?.subItems) continue
      if (rule.effect === "禁止") {
        for (const sub of featureItem.subItems) {
          if ((sub.attributes ?? []).some(a => a.key === tgt.attrKey && a.value === tgt.attrValue)) {
            result.set(sub.id, "blocked")
          }
        }
      } else {
        for (const sub of featureItem.subItems) {
          const isMatch = (sub.attributes ?? []).some(a => a.key === tgt.attrKey && a.value === tgt.attrValue)
          if (isMatch) { result.set(sub.id, "allowed") }
          else if (result.get(sub.id) !== "allowed") { result.set(sub.id, "blocked") }
        }
      }
    }
  }
  return result
}

// ── 基础约束检查：某子物料是否被基础约束禁止 ────────────────────────────────
function computeBasicConstraints(
  constraints: ConfigConstraint[],
  selections: SelectionMap,
  bomItems: BOMChildItem[],
): Map<string, boolean> {  // subItemId -> isBlocked
  const blocked = new Map<string, boolean>()
  const subItemMap = new Map<string, BOMChildItem>()
  for (const item of bomItems) {
    if (item.materialAttr === "特征类" && item.subItems) {
      for (const sub of item.subItems) subItemMap.set(sub.id, sub)
    }
  }
  for (const rule of constraints) {
    if (!rule.isActive) continue
    if (rule.type !== "互斥") continue
    // 如果 source 已被选中，则 target 被禁止
    if (rule.sourceMatchMode === "material" && rule.sourceItemId && selections[rule.featureItemId] === rule.sourceItemId) {
      if (rule.targetItemId) blocked.set(rule.targetItemId, true)
    }
    // 反向：target 已被选中时 source 也被禁止
    if (rule.targetMatchMode === "material" && rule.targetItemId && selections[rule.targetFeatureItemId] === rule.targetItemId) {
      if (rule.sourceItemId) blocked.set(rule.sourceItemId, true)
    }
    // 属性模式互斥
    if (rule.sourceMatchMode === "attribute" && rule.sourceAttrConditions?.length) {
      const srcFeatureItems = bomItems.find(i => i.id === rule.featureItemId)
      const selectedSrcId = selections[rule.featureItemId]
      if (selectedSrcId && srcFeatureItems?.subItems) {
        const selectedSrc = srcFeatureItems.subItems.find(s => s.id === selectedSrcId)
        if (selectedSrc) {
          let srcMatch = (selectedSrc.attributes ?? []).some(
            a => a.key === rule.sourceAttrConditions[0].key && a.value === rule.sourceAttrConditions[0].value
          )
          if (srcMatch && rule.targetAttrConditions?.length) {
            const tgtFeatureItems = bomItems.find(i => i.id === rule.targetFeatureItemId)
            if (tgtFeatureItems?.subItems) {
              for (const sub of tgtFeatureItems.subItems) {
                if ((sub.attributes ?? []).some(
                  a => a.key === rule.targetAttrConditions[0].key && a.value === rule.targetAttrConditions[0].value
                )) {
                  blocked.set(sub.id, true)
                }
              }
            }
          }
        }
      }
    }
  }
  return blocked
}

function getFeatureItems(bomItems: BOMChildItem[]): BOMChildItem[] {
  return bomItems.filter(i => i.materialAttr === "特征类" && Array.isArray(i.subItems) && i.subItems.length > 0)
}

// ── 主组件 ────────────────────────────────────────────────────────────────
export function ConfigurePage({ record, onBack, onFinish }: ConfigurePageProps) {
  const featureItems = useMemo(() => getFeatureItems(record.bomItems), [record.bomItems])
  const [activeFeatureId, setActiveFeatureId] = useState<string>(featureItems[0]?.id ?? "")
  const [selections, setSelections] = useState<SelectionMap>({})
  const [viewMode, setViewMode] = useState<ViewMode>("guided")

  const constraintResult = useMemo(
    () => computeConstraints(record.attributeConstraints ?? [], selections, record.bomItems),
    [record.attributeConstraints, record.bomItems, selections]
  )

  const basicBlockedResult = useMemo(
    () => computeBasicConstraints(record.constraints ?? [], selections, record.bomItems),
    [record.constraints, record.bomItems, selections]
  )

  const activeFeature = featureItems.find(f => f.id === activeFeatureId)
  const totalFeatures = featureItems.length
  const selectedCount = Object.keys(selections).length
  const allSelected = selectedCount === totalFeatures

  const handleSelect = (featureId: string, subItemId: string) => {
    const attrStatus = constraintResult.get(subItemId)
    const isBasicBlocked = basicBlockedResult.get(subItemId)
    if (attrStatus === "blocked" || isBasicBlocked) return
    setSelections(prev => ({ ...prev, [featureId]: subItemId }))
    if (viewMode === "list") {
      const currentIdx = featureItems.findIndex(f => f.id === featureId)
      const next = featureItems.slice(currentIdx + 1).find(f => !selections[f.id] && f.id !== featureId)
      if (next) setActiveFeatureId(next.id)
    }
  }

  const handleDeselect = (featureId: string) => {
    setSelections(prev => {
      const next = { ...prev }
      delete next[featureId]
      return next
    })
  }

  const handleFinish = () => {
    if (!allSelected) return
    onFinish(selections)
  }

  return (
    <div className="flex flex-col h-full bg-[#f5f7fa]">
      {/* ── 顶栏 ── */}
      <div className="bg-white border-b border-[#e5e9ef] px-5 py-3 flex items-center gap-4 shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-[13px] text-[#4a90d9] hover:text-[#1677ff] transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          返回超级BOM列表
        </button>
        <div className="w-px h-4 bg-[#e5e9ef]" />
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[13px] font-medium text-[#333] truncate">{record.productName}</span>
          <span className="text-[11px] text-[#8c8c8c] font-mono">{record.bomCode}</span>
          <span className="text-[10px] bg-[#e6f4ff] text-[#1677ff] px-1.5 py-0.5 rounded">{record.currentVersion}</span>
        </div>
        <div className="ml-auto flex items-center gap-3">
          {/* 进度指示 */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              {featureItems.map((f) => (
                <div key={f.id} className={cn(
                  "w-2 h-2 rounded-full transition-colors",
                  selections[f.id] ? "bg-[#52c41a]" : f.id === activeFeatureId ? "bg-[#4a90d9]" : "bg-[#e5e9ef]"
                )} />
              ))}
            </div>
            <span className="text-[12px] text-[#8c8c8c]">{selectedCount}/{totalFeatures} 已选配</span>
          </div>
          {/* 视图切换 */}
          <div className="flex items-center gap-0.5 bg-[#f5f7fa] rounded-lg p-0.5 border border-[#e5e9ef]">
            <button
              onClick={() => setViewMode("guided")}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] transition-all",
                viewMode === "guided"
                  ? "bg-white text-[#722ed1] shadow-sm font-medium"
                  : "text-[#8c8c8c] hover:text-[#555]"
              )}
            >
              <Sparkles className="h-3.5 w-3.5" />
              引导
            </button>
            <button
              onClick={() => setViewMode("matrix")}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] transition-all",
                viewMode === "matrix"
                  ? "bg-white text-[#1677ff] shadow-sm font-medium"
                  : "text-[#8c8c8c] hover:text-[#555]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              矩阵
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] transition-all",
                viewMode === "list"
                  ? "bg-white text-[#1677ff] shadow-sm font-medium"
                  : "text-[#8c8c8c] hover:text-[#555]"
              )}
            >
              <List className="h-3.5 w-3.5" />
              列表
            </button>
          </div>
          <Button
            size="sm"
            disabled={!allSelected}
            onClick={handleFinish}
            className={cn(
              "text-[12px] h-7 px-4",
              allSelected ? "bg-[#4a90d9] hover:bg-[#1677ff] text-white" : "bg-[#e5e9ef] text-[#bbb] cursor-not-allowed"
            )}
          >
            <PackageCheck className="h-3.5 w-3.5 mr-1" />
            完成选配
          </Button>
        </div>
      </div>

      {/* ── 主内容区 ── */}
      {viewMode === "guided" ? (
        <GuidedView
          featureItems={featureItems}
          selections={selections}
          constraintResult={constraintResult}
          basicBlockedResult={basicBlockedResult}
          onSelect={handleSelect}
          onDeselect={handleDeselect}
        />
      ) : viewMode === "matrix" ? (
        <MatrixView
          featureItems={featureItems}
          selections={selections}
          constraintResult={constraintResult}
          basicBlockedResult={basicBlockedResult}
          constraints={record.constraints ?? []}
          attributeConstraints={record.attributeConstraints ?? []}
          onSelect={handleSelect}
          onFinish={handleFinish}
          allSelected={allSelected}
        />
      ) : (
        <ListView
          featureItems={featureItems}
          activeFeatureId={activeFeatureId}
          selections={selections}
          constraintResult={constraintResult}
          basicBlockedResult={basicBlockedResult}
          attributeConstraints={record.attributeConstraints ?? []}
          onSelect={handleSelect}
          onNavigate={setActiveFeatureId}
          onFinish={handleFinish}
          allSelected={allSelected}
        />
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// 引导选配视图：Excel 式配置选型表
// 列 = 特征类（金色列头 + 蓝色子列头），行 = 选项，销售人员按列勾选
// ═══════════════════════════════════════════════════════════════════════════
interface GuidedViewProps {
  featureItems: BOMChildItem[]
  selections: SelectionMap
  constraintResult: Map<string, "allowed" | "blocked" | "normal">
  basicBlockedResult: Map<string, boolean>
  onSelect: (featureId: string, subItemId: string) => void
  onDeselect: (featureId: string) => void
}

/** 为每个子物料生成销售人员友好的"材料描述"：优先取属性值拼接 */
function buildMaterialLabel(sub: BOMChildItem): string {
  const attrs = sub.attributes ?? []
  if (attrs.length === 0) return sub.materialName
  // 取前两个最重要的属性拼接
  return attrs.slice(0, 2).map(a => a.value).join(" / ")
}

/** 为子物料生成备注文字：规格 + 剩余属性 */
function buildRemarkLabel(sub: BOMChildItem): string {
  const parts: string[] = []
  if (sub.specification) parts.push(sub.specification)
  const attrs = sub.attributes ?? []
  if (attrs.length > 2) {
    parts.push(attrs.slice(2).map(a => `${a.key}:${a.value}`).join(", "))
  }
  return parts.join("  ")
}

function GuidedView({
  featureItems, selections,
  constraintResult, basicBlockedResult,
  onSelect, onDeselect,
}: GuidedViewProps) {
  if (featureItems.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Info className="h-10 w-10 text-[#d9d9d9] mx-auto mb-3" />
          <p className="text-[14px] text-[#8c8c8c]">该超级BOM没有需要选配的特征类</p>
        </div>
      </div>
    )
  }

  const maxRows = Math.max(...featureItems.map(f => f.subItems?.length ?? 0))
  // 每个特征类固定占两个子列：材料 + 备注
  // 列宽：序号列40px，每个特征类：勾选32 + 材料180 + 备注200 = 412px，加边框
  const colWidth = { check: 36, label: 176, remark: 200 }

  return (
    <div className="flex-1 overflow-auto">
      {/* 顶部说明栏 */}
      <div className="bg-white border-b border-[#e5e9ef] px-6 py-2.5 flex items-center gap-3 shrink-0">
        <Sparkles className="h-3.5 w-3.5 text-[#d48806]" />
        <span className="text-[12px] text-[#8c8c8c]">
          根据您了解的材质、规格等特性，在每列中勾选对应选项完成选配；灰色行为当前配置规则限制项
        </span>
        <div className="ml-auto flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-[11px] text-[#8c8c8c]">
            <span className="w-3 h-3 rounded-sm bg-[#fffbe6] border border-[#d48806] inline-block" />
            已选配
          </span>
          <span className="flex items-center gap-1.5 text-[11px] text-[#8c8c8c]">
            <span className="w-3 h-3 rounded-sm bg-[#f6ffed] border border-[#b7eb8f] inline-block" />
            规则允许
          </span>
          <span className="flex items-center gap-1.5 text-[11px] text-[#8c8c8c]">
            <span className="w-3 h-3 rounded-sm bg-[#f5f5f5] border border-[#d9d9d9] inline-block" />
            规则限制
          </span>
        </div>
      </div>

      <div className="p-5 overflow-auto">
        <table
          className="border-collapse"
          style={{ minWidth: featureItems.length * (colWidth.check + colWidth.label + colWidth.remark) + 40 }}
        >
          {/* ── 行1：金色顶头 - 特征类名称（横跨3子列） ── */}
          <thead>
            <tr>
              {/* 序号列 */}
              <th
                rowSpan={3}
                className="border border-[#bfbfbf] bg-[#595959] text-white text-[11px] font-medium px-2 text-center align-middle"
                style={{ width: 40, minWidth: 40 }}
              >
                序
              </th>
              {featureItems.map((feature, idx) => {
                const isSelected = !!selections[feature.id]
                return (
                  <th
                    key={feature.id}
                    colSpan={3}
                    className={cn(
                      "border border-[#bfbfbf] text-[12px] font-bold text-center px-3 py-2.5",
                      isSelected
                        ? "bg-[#d4a017] text-white"
                        : "bg-[#c89b20] text-white"
                    )}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <span className="text-[10px] font-normal opacity-80">第{idx + 1}位</span>
                      <span>{feature.materialName}</span>
                      {isSelected && (
                        <span className="flex items-center gap-1 text-[9px] bg-white/20 px-1.5 py-0.5 rounded-full">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          已选配
                        </span>
                      )}
                    </div>
                  </th>
                )
              })}
            </tr>

            {/* ── 行2：蓝色 - 特征类编码/说明 ── */}
            <tr>
              {featureItems.map((feature) => (
                <th
                  key={feature.id}
                  colSpan={3}
                  className="border border-[#bfbfbf] bg-[#2b5dab] text-white text-[11px] font-normal text-center px-3 py-1.5"
                >
                  <span className="font-mono opacity-75 text-[10px]">{feature.materialCode}</span>
                  {feature.remark && (
                    <span className="ml-2 text-[10px] opacity-90">{feature.remark}</span>
                  )}
                  {!feature.remark && (
                    <span className="ml-2 text-[10px] opacity-75">{(feature.subItems?.length ?? 0)} 个可选项</span>
                  )}
                </th>
              ))}
            </tr>

            {/* ── 行3：深蓝色 - 子列头（选 / 材料 / 备注） ── */}
            <tr>
              {featureItems.map((feature) => (
                <React.Fragment key={feature.id}>
                  <th
                    className="border border-[#bfbfbf] bg-[#1e4080] text-white text-[11px] font-medium text-center py-2"
                    style={{ width: colWidth.check, minWidth: colWidth.check }}
                  >
                    选
                  </th>
                  <th
                    className="border border-[#bfbfbf] bg-[#1e4080] text-white text-[11px] font-medium text-center py-2"
                    style={{ width: colWidth.label, minWidth: colWidth.label }}
                  >
                    材料
                  </th>
                  <th
                    className="border border-[#bfbfbf] bg-[#1e4080] text-white text-[11px] font-medium text-center py-2"
                    style={{ width: colWidth.remark, minWidth: colWidth.remark }}
                  >
                    备注
                  </th>
                </React.Fragment>
              ))}
            </tr>
          </thead>

          {/* ── 数据行 ── */}
          <tbody>
            {Array.from({ length: maxRows }).map((_, rowIdx) => (
              <tr key={rowIdx} className="group">
                {/* 序号 */}
                <td
                  className="border border-[#d9d9d9] bg-[#fafafa] text-[11px] text-center text-[#8c8c8c] py-0"
                  style={{ width: 40 }}
                >
                  {rowIdx + 1}
                </td>

                {featureItems.map((feature) => {
                  const sub = feature.subItems?.[rowIdx]
                  const isCurrentSelected = sub ? selections[feature.id] === sub.id : false
                  const attrStatus = sub ? (constraintResult.get(sub.id) ?? "normal") : "normal"
                  const isBasicBlocked = sub ? (basicBlockedResult.get(sub.id) ?? false) : false
                  const isBlocked = attrStatus === "blocked" || isBasicBlocked
                  const isAllowed = attrStatus === "allowed"
                  const featureSelected = !!selections[feature.id]

                  if (!sub) {
                    // 空单元格：该列此行无选项
                    return (
                      <React.Fragment key={feature.id}>
                        <td className="border border-[#e5e9ef] bg-[#fafafa]" />
                        <td className="border border-[#e5e9ef] bg-[#fafafa] text-center text-[#d9d9d9] text-[11px] py-2.5">
                          ·
                        </td>
                        <td className="border border-[#e5e9ef] bg-[#fafafa]" />
                      </React.Fragment>
                    )
                  }

                  const materialLabel = buildMaterialLabel(sub)
                  const remarkLabel = buildRemarkLabel(sub)

                  // 行背景色决策
                  const rowBg = isCurrentSelected
                    ? "bg-[#fffbe6]"
                    : isBlocked
                      ? "bg-[#f5f5f5]"
                      : isAllowed
                        ? "bg-[#f6ffed]"
                        : rowIdx % 2 === 0 ? "bg-white" : "bg-[#fafcff]"

                  const handleRowClick = () => {
                    if (isBlocked) return
                    if (isCurrentSelected) {
                      onDeselect(feature.id)
                    } else {
                      onSelect(feature.id, sub.id)
                    }
                  }

                  return (
                    <React.Fragment key={feature.id}>
                      {/* 勾选列 */}
                      <td
                        onClick={handleRowClick}
                        className={cn(
                          "border border-[#d9d9d9] text-center py-2.5 transition-colors",
                          rowBg,
                          isBlocked ? "cursor-not-allowed opacity-40" : "cursor-pointer hover:bg-[#e6f4ff]"
                        )}
                        style={{ width: colWidth.check }}
                      >
                        {isCurrentSelected ? (
                          <div className="flex items-center justify-center">
                            <div className="w-4 h-4 rounded-full bg-[#d48806] border-2 border-[#d48806] flex items-center justify-center">
                              <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />
                            </div>
                          </div>
                        ) : isBlocked ? (
                          <div className="flex items-center justify-center">
                            <Ban className="h-3.5 w-3.5 text-[#d9d9d9]" />
                          </div>
                        ) : (
                          <div className="flex items-center justify-center">
                            <div className="w-4 h-4 rounded-full border-2 border-[#d9d9d9] group-hover:border-[#4a90d9] transition-colors" />
                          </div>
                        )}
                      </td>

                      {/* 材料列 */}
                      <td
                        onClick={handleRowClick}
                        className={cn(
                          "border border-[#d9d9d9] px-3 py-2.5 transition-colors",
                          rowBg,
                          isBlocked ? "cursor-not-allowed" : "cursor-pointer hover:bg-[#e6f4ff]"
                        )}
                        style={{ width: colWidth.label }}
                      >
                        <div className="flex items-center gap-1.5">
                          {isBlocked ? (
                            <span className="text-[12px] text-[#bfbfbf] line-through">{materialLabel}</span>
                          ) : isCurrentSelected ? (
                            <span className="text-[12px] font-semibold text-[#d48806]">{materialLabel}</span>
                          ) : (
                            <span className="text-[12px] text-[#262626]">{materialLabel}</span>
                          )}
                          {isAllowed && !isCurrentSelected && !isBlocked && (
                            <span className="text-[9px] bg-[#f6ffed] text-[#389e0d] border border-[#b7eb8f] px-1 py-0.5 rounded shrink-0">
                              推荐
                            </span>
                          )}
                          {featureSelected && !isCurrentSelected && !isBlocked && (
                            <span className="text-[9px] text-[#bfbfbf] shrink-0">未选</span>
                          )}
                        </div>
                      </td>

                      {/* 备注列 */}
                      <td
                        onClick={handleRowClick}
                        className={cn(
                          "border border-[#d9d9d9] px-3 py-2.5 transition-colors",
                          rowBg,
                          isBlocked ? "cursor-not-allowed" : "cursor-pointer hover:bg-[#e6f4ff]"
                        )}
                        style={{ width: colWidth.remark }}
                      >
                        <div className="flex flex-wrap items-center gap-1">
                          {isBlocked ? (
                            <span className="text-[10px] text-[#bfbfbf]">规则限制，不可选</span>
                          ) : (
                            <>
                              {(sub.attributes ?? []).map(attr => (
                                <span
                                  key={attr.key}
                                  className={cn(
                                    "text-[9px] px-1.5 py-0.5 rounded border shrink-0",
                                    isCurrentSelected
                                      ? "bg-[#fff1b8] border-[#d48806] text-[#873800]"
                                      : isAllowed
                                        ? "bg-[#f6ffed] border-[#b7eb8f] text-[#389e0d]"
                                        : "bg-[#f5f5f5] border-[#e5e9ef] text-[#8c8c8c]"
                                  )}
                                >
                                  {attr.key}: {attr.value}
                                </span>
                              ))}
                              {sub.specification && !(sub.attributes ?? []).length && (
                                <span className="text-[10px] text-[#8c8c8c]">{sub.specification}</span>
                              )}
                              {sub.remark && (
                                <span className="text-[10px] text-[#8c8c8c] italic">{sub.remark}</span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </React.Fragment>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// 矩阵视图
// ═══════════════════════════════════════════════════════════════════════════
interface MatrixViewProps {
  featureItems: BOMChildItem[]
  selections: SelectionMap
  constraintResult: Map<string, "allowed" | "blocked" | "normal">
  basicBlockedResult: Map<string, boolean>
  constraints: ConfigConstraint[]
  attributeConstraints: AttributeConstraint[]
  onSelect: (featureId: string, subItemId: string) => void
  onFinish: () => void
  allSelected: boolean
}

function MatrixView({
  featureItems, selections, constraintResult, basicBlockedResult,
  constraints, attributeConstraints, onSelect, onFinish, allSelected,
}: MatrixViewProps) {
  if (featureItems.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <Info className="h-10 w-10 text-[#d9d9d9] mx-auto mb-3" />
          <p className="text-[14px] text-[#8c8c8c]">该超级BOM没有需要选配的特征类</p>
        </div>
      </div>
    )
  }

  // 所有行数（最多子项数量）
  const maxRows = Math.max(...featureItems.map(f => f.subItems?.length ?? 0))

  return (
    <div className="flex-1 overflow-auto p-5">
      {/* 矩阵主体 */}
      <div
        className="inline-flex gap-4 min-w-full"
        style={{ minWidth: featureItems.length * 220 + (featureItems.length - 1) * 16 }}
      >
        {featureItems.map((feature) => {
          const isSelected = !!selections[feature.id]
          const selectedSub = isSelected ? feature.subItems?.find(s => s.id === selections[feature.id]) : null
          const hasBlocked = (feature.subItems ?? []).some(
            s => constraintResult.get(s.id) === "blocked" || basicBlockedResult.get(s.id)
          )

          return (
            <div key={feature.id} className="flex flex-col" style={{ width: 220, minWidth: 220 }}>
              {/* 列头 */}
              <div className={cn(
                "rounded-xl border-2 p-3 mb-3 transition-all",
                isSelected
                  ? "border-[#52c41a] bg-[#f6ffed]"
                  : hasBlocked
                    ? "border-[#ffd591] bg-[#fffbe6]"
                    : "border-[#e5e9ef] bg-white"
              )}>
                <div className="flex items-center gap-2 mb-1">
                  {isSelected
                    ? <CheckCircle2 className="h-4 w-4 text-[#52c41a] shrink-0" />
                    : hasBlocked
                      ? <AlertTriangle className="h-4 w-4 text-[#d46b08] shrink-0" />
                      : <Circle className="h-4 w-4 text-[#d9d9d9] shrink-0" />
                  }
                  <span className="text-[12px] font-semibold text-[#1a1a2e] leading-tight truncate">
                    {feature.materialName}
                  </span>
                </div>
                <p className="text-[10px] font-mono text-[#bbb] truncate pl-6">{feature.materialCode}</p>
                {isSelected && selectedSub && (
                  <div className="mt-2 pl-6">
                    <span className="text-[10px] text-[#389e0d] bg-[#f6ffed] border border-[#b7eb8f] rounded px-1.5 py-0.5 truncate block">
                      {selectedSub.materialName}
                    </span>
                  </div>
                )}
                {!isSelected && (
                  <p className="text-[10px] text-[#bbb] mt-1 pl-6">
                    {feature.subItems?.length ?? 0} 个可选
                  </p>
                )}
              </div>

              {/* 子物料卡片列（方形） */}
              <div className="flex flex-col gap-3">
                {(feature.subItems ?? []).map((sub) => {
                  const attrStatus = constraintResult.get(sub.id) ?? "normal"
                  const isBasicBlocked = basicBlockedResult.get(sub.id) ?? false
                  const isBlocked = attrStatus === "blocked" || isBasicBlocked
                  const isAllowed = attrStatus === "allowed" && !isBasicBlocked
                  const isCurrentlySelected = selections[feature.id] === sub.id

                  return (
                    <button
                      key={sub.id}
                      onClick={() => onSelect(feature.id, sub.id)}
                      disabled={isBlocked}
                      style={{ width: 220, height: 220 }}
                      className={cn(
                        "rounded-xl border-2 p-3 transition-all flex flex-col items-start text-left relative overflow-hidden",
                        isCurrentlySelected
                          ? "border-[#4a90d9] bg-[#f0f7ff] shadow-md"
                          : isBlocked
                            ? "border-[#ffccc7] bg-[#fff1f0] cursor-not-allowed opacity-60"
                            : isAllowed
                              ? "border-[#b7eb8f] bg-[#f6ffed] hover:border-[#52c41a] hover:shadow-md cursor-pointer"
                              : "border-[#e5e9ef] bg-white hover:border-[#91caff] hover:shadow-md cursor-pointer"
                      )}
                    >
                      {/* 状态角标 */}
                      <div className="absolute top-2.5 right-2.5">
                        {isCurrentlySelected ? (
                          <CheckCircle2 className="h-5 w-5 text-[#4a90d9]" />
                        ) : isBlocked ? (
                          <Ban className="h-4 w-4 text-[#ff4d4f]" />
                        ) : isAllowed ? (
                          <CheckCircle2 className="h-4 w-4 text-[#52c41a]" />
                        ) : (
                          <Circle className="h-4 w-4 text-[#d9d9d9]" />
                        )}
                      </div>

                      {/* 物料名称 */}
                      <div className="flex-1 flex flex-col gap-1 w-full pr-6">
                        <span className={cn(
                          "text-[12px] font-semibold leading-tight line-clamp-2",
                          isBlocked ? "text-[#ff7875] line-through" : isCurrentlySelected ? "text-[#1677ff]" : "text-[#1a1a2e]"
                        )}>
                          {sub.materialName}
                        </span>
                        <span className="text-[10px] font-mono text-[#aaa] truncate">{sub.materialCode}</span>
                        {sub.specification && (
                          <span className="text-[10px] text-[#8c8c8c] line-clamp-2 leading-relaxed">{sub.specification}</span>
                        )}
                      </div>

                      {/* 属性标签区 */}
                      {(sub.attributes ?? []).length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1 w-full">
                          {(sub.attributes ?? []).slice(0, 3).map(attr => (
                            <span key={attr.key} className={cn(
                              "text-[9px] px-1 py-0.5 rounded border truncate max-w-full",
                              isCurrentlySelected
                                ? "bg-[#e6f4ff] border-[#91caff] text-[#1677ff]"
                                : isBlocked
                                  ? "bg-[#fff1f0] border-[#ffccc7] text-[#cf1322]"
                                  : "bg-[#fafafa] border-[#e5e9ef] text-[#666]"
                            )}>
                              {attr.key}: {attr.value}
                            </span>
                          ))}
                          {(sub.attributes ?? []).length > 3 && (
                            <span className="text-[9px] text-[#bbb]">+{(sub.attributes ?? []).length - 3}</span>
                          )}
                        </div>
                      )}

                      {/* 底部：用量 + 状态徽章 */}
                      <div className="flex items-center justify-between w-full mt-1 pt-1 border-t border-[#f0f0f0]">
                        <span className="text-[10px] text-[#999]">×{sub.quantity} {sub.unit}</span>
                        {isCurrentlySelected && (
                          <span className="text-[9px] bg-[#e6f4ff] text-[#1677ff] px-1.5 py-0.5 rounded">当前选配</span>
                        )}
                        {isBlocked && (
                          <span className="text-[9px] bg-[#fff1f0] text-[#cf1322] px-1.5 py-0.5 rounded">约束禁止</span>
                        )}
                        {isAllowed && !isCurrentlySelected && (
                          <span className="text-[9px] bg-[#f6ffed] text-[#389e0d] px-1.5 py-0.5 rounded">规则允许</span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* ── 配置规则平铺区 ── */}
      <ConstraintRulesPanel
        constraints={constraints}
        attributeConstraints={attributeConstraints}
        featureItems={featureItems}
        selections={selections}
      />
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// 配置规则平铺面板
// ═══════════════════════════════════════════════════════════════════════════
interface ConstraintRulesPanelProps {
  constraints: ConfigConstraint[]
  attributeConstraints: AttributeConstraint[]
  featureItems: BOMChildItem[]
  selections: SelectionMap
}

function ConstraintRulesPanel({ constraints, attributeConstraints, featureItems, selections }: ConstraintRulesPanelProps) {
  const totalRules = constraints.length + attributeConstraints.length
  if (totalRules === 0) return null

  const subItemMap = new Map<string, BOMChildItem>()
  for (const f of featureItems) {
    for (const s of f.subItems ?? []) subItemMap.set(s.id, s)
  }

  // 判断某条基础约束的触发状态
  const getConstraintTriggerStatus = (c: ConfigConstraint): "triggered" | "idle" => {
    if (c.type === "互斥" && c.sourceMatchMode === "material" && c.sourceItemId) {
      if (selections[c.featureItemId] === c.sourceItemId) return "triggered"
    }
    return "idle"
  }

  // 判断属性约束触发状态
  const getAttrConstraintTriggerStatus = (rule: AttributeConstraint): "triggered" | "idle" => {
    const condsMet = rule.conditions.map(cond => {
      const selId = selections[cond.featureId]
      if (!selId) return false
      const sub = subItemMap.get(selId)
      return (sub?.attributes ?? []).some(a => a.key === cond.attrKey && a.value === cond.attrValue)
    })
    const triggered = rule.conditionLogic === "AND" ? condsMet.every(Boolean) : condsMet.some(Boolean)
    return triggered ? "triggered" : "idle"
  }

  const typeColors: Record<string, string> = {
    "互斥": "bg-[#fff1f0] text-[#cf1322] border-[#ffccc7]",
    "依赖": "bg-[#e6f4ff] text-[#1677ff] border-[#91caff]",
    "必选": "bg-[#fff7e6] text-[#d46b08] border-[#ffd591]",
    "与条件": "bg-[#f9f0ff] text-[#722ed1] border-[#d3adf7]",
    "或条件": "bg-[#f0f5ff] text-[#2f54eb] border-[#adc6ff]",
  }

  return (
    <div className="mt-6 border-t border-[#e5e9ef] pt-5">
      <div className="flex items-center gap-2 mb-3">
        <Zap className="h-4 w-4 text-[#faad14]" />
        <span className="text-[13px] font-semibold text-[#1a1a2e]">配置规则</span>
        <span className="text-[10px] bg-[#f5f7fa] border border-[#e5e9ef] text-[#8c8c8c] px-2 py-0.5 rounded-full">
          共 {totalRules} 条
        </span>
        <span className="text-[11px] text-[#bbb] ml-1">· 实时高亮触发状态</span>
      </div>

      <div className="flex flex-wrap gap-3">
        {/* 基础约束规则 */}
        {constraints.map(c => {
          const triggerStatus = getConstraintTriggerStatus(c)
          const isTriggered = triggerStatus === "triggered"
          const typeColor = typeColors[c.type] ?? "bg-[#fafafa] text-[#555] border-[#e5e9ef]"

          return (
            <div
              key={c.id}
              className={cn(
                "rounded-xl border-2 p-3 transition-all",
                isTriggered
                  ? c.type === "互斥" ? "border-[#ff4d4f] bg-[#fff1f0] shadow-sm" : "border-[#4a90d9] bg-[#f0f7ff] shadow-sm"
                  : "border-[#e5e9ef] bg-white"
              )}
              style={{ width: 220, minWidth: 220 }}
            >
              {/* 类型徽章 + 触发状态 */}
              <div className="flex items-center gap-1.5 mb-2">
                <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium", typeColor)}>
                  {c.type}
                </span>
                {isTriggered && (
                  <span className={cn(
                    "text-[9px] px-1.5 py-0.5 rounded",
                    c.type === "互斥" ? "bg-[#ff4d4f] text-white" : "bg-[#52c41a] text-white"
                  )}>
                    已触发
                  </span>
                )}
                {!c.isActive && (
                  <span className="text-[9px] bg-[#f5f5f5] text-[#bbb] px-1.5 py-0.5 rounded border border-[#e5e9ef]">已禁用</span>
                )}
              </div>

              {/* 规则描述 */}
              <p className="text-[11px] text-[#333] leading-relaxed line-clamp-2 mb-2">
                {c.description || `${c.featureItemName} ${c.type} 规则`}
              </p>

              {/* 条件 → 结果 */}
              <div className="flex items-start gap-1.5 text-[10px]">
                <div className="flex-1 min-w-0">
                  <p className="text-[#8c8c8c] mb-0.5">条件</p>
                  <p className="text-[#555] truncate font-medium">
                    {c.sourceMatchMode === "material"
                      ? c.sourceItemName || c.featureItemName
                      : (c.sourceAttrConditions?.[0]
                          ? `${c.sourceAttrConditions[0].key}=${c.sourceAttrConditions[0].value}`
                          : c.featureItemName)
                    }
                  </p>
                </div>
                <span className="text-[#d9d9d9] mt-3">→</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[#8c8c8c] mb-0.5">结论</p>
                  <p className="text-[#555] truncate font-medium">
                    {c.targetMatchMode === "material"
                      ? c.targetItemName || c.targetFeatureItemName
                      : (c.targetAttrConditions?.[0]
                          ? `${c.targetAttrConditions[0].key}=${c.targetAttrConditions[0].value}`
                          : c.targetFeatureItemName)
                    }
                  </p>
                </div>
              </div>
            </div>
          )
        })}

        {/* 属性约束规则 */}
        {attributeConstraints.map(rule => {
          const triggerStatus = getAttrConstraintTriggerStatus(rule)
          const isTriggered = triggerStatus === "triggered"
          const effectColor = rule.effect === "禁止"
            ? "bg-[#fff1f0] text-[#cf1322] border-[#ffccc7]"
            : "bg-[#f6ffed] text-[#389e0d] border-[#b7eb8f]"

          return (
            <div
              key={rule.id}
              className={cn(
                "rounded-xl border-2 p-3 transition-all",
                isTriggered
                  ? rule.effect === "禁止"
                    ? "border-[#ff4d4f] bg-[#fff1f0] shadow-sm"
                    : "border-[#52c41a] bg-[#f6ffed] shadow-sm"
                  : "border-[#e5e9ef] bg-white"
              )}
              style={{ width: 220, minWidth: 220 }}
            >
              {/* 类型徽章 + 效果 + 触发状态 */}
              <div className="flex items-center gap-1 mb-2 flex-wrap">
                <span className="text-[10px] bg-[#f9f0ff] text-[#722ed1] border border-[#d3adf7] px-1.5 py-0.5 rounded font-medium">
                  属性约束
                </span>
                <span className={cn("text-[10px] px-1.5 py-0.5 rounded border font-medium", effectColor)}>
                  {rule.effect}
                </span>
                {isTriggered && (
                  <span className={cn(
                    "text-[9px] px-1.5 py-0.5 rounded",
                    rule.effect === "禁止" ? "bg-[#ff4d4f] text-white" : "bg-[#52c41a] text-white"
                  )}>
                    已触发
                  </span>
                )}
                {!rule.isActive && (
                  <span className="text-[9px] bg-[#f5f5f5] text-[#bbb] px-1.5 py-0.5 rounded border border-[#e5e9ef]">已禁用</span>
                )}
              </div>

              {/* 规则名称 */}
              <p className="text-[11px] font-medium text-[#333] leading-tight line-clamp-1 mb-1">{rule.name}</p>
              <p className="text-[10px] text-[#8c8c8c] leading-relaxed line-clamp-2 mb-2">{rule.description}</p>

              {/* 条件列表 */}
              <div className="text-[10px]">
                <p className="text-[#aaa] mb-1">触发条件（{rule.conditionLogic}）</p>
                {rule.conditions.slice(0, 2).map((cond) => {
                  const selId = selections[cond.featureId]
                  const sub = selId ? new Map(
                    featureItems.flatMap(f => (f.subItems ?? []).map(s => [s.id, s]))
                  ).get(selId) : null
                  const isMet = sub && (sub.attributes ?? []).some(a => a.key === cond.attrKey && a.value === cond.attrValue)
                  return (
                    <div key={cond.id} className={cn(
                      "flex items-center gap-1 px-1.5 py-0.5 rounded mb-0.5",
                      isMet ? "bg-[#f6ffed]" : "bg-[#fafafa]"
                    )}>
                      <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", isMet ? "bg-[#52c41a]" : "bg-[#d9d9d9]")} />
                      <span className={cn("truncate", isMet ? "text-[#389e0d]" : "text-[#8c8c8c]")}>
                        {cond.attrKey}={cond.attrValue}
                      </span>
                    </div>
                  )
                })}
                {rule.conditions.length > 2 && (
                  <span className="text-[9px] text-[#bbb]">+{rule.conditions.length - 2} 条件</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
// 列表视图（保留原有左导航 + 右卡片布局）
// ═══════════════════════════════════════════════════════════════════════════
interface ListViewProps {
  featureItems: BOMChildItem[]
  activeFeatureId: string
  selections: SelectionMap
  constraintResult: Map<string, "allowed" | "blocked" | "normal">
  basicBlockedResult: Map<string, boolean>
  attributeConstraints: AttributeConstraint[]
  onSelect: (featureId: string, subItemId: string) => void
  onNavigate: (id: string) => void
  onFinish: () => void
  allSelected: boolean
}

function ListView({
  featureItems, activeFeatureId, selections, constraintResult, basicBlockedResult,
  attributeConstraints, onSelect, onNavigate, onFinish, allSelected,
}: ListViewProps) {
  const activeFeature = featureItems.find(f => f.id === activeFeatureId)

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* 左侧特征类导航 */}
      <div className="w-64 shrink-0 bg-white border-r border-[#e5e9ef] flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e5e9ef]">
          <p className="text-[11px] text-[#8c8c8c] font-medium uppercase tracking-wide">选配项目</p>
          <p className="text-[12px] text-[#555] mt-0.5">共 {featureItems.length} 个特征类需要选配</p>
        </div>
        <div className="flex-1 overflow-y-auto py-1">
          {featureItems.map((feature) => {
            const isActive = feature.id === activeFeatureId
            const isSelected = !!selections[feature.id]
            const selectedSub = isSelected ? feature.subItems?.find(s => s.id === selections[feature.id]) : null
            const hasBlockedSubs = (feature.subItems ?? []).some(
              s => constraintResult.get(s.id) === "blocked" || basicBlockedResult.get(s.id)
            )
            return (
              <button
                key={feature.id}
                onClick={() => onNavigate(feature.id)}
                className={cn(
                  "w-full flex items-start gap-3 px-4 py-3 text-left transition-colors border-l-2",
                  isActive ? "bg-[#f0f7ff] border-l-[#4a90d9]" : "border-l-transparent hover:bg-[#fafafa]"
                )}
              >
                <div className="mt-0.5 shrink-0">
                  {isSelected
                    ? <CheckCircle2 className="h-4 w-4 text-[#52c41a]" />
                    : <Circle className={cn("h-4 w-4", isActive ? "text-[#4a90d9]" : "text-[#d9d9d9]")} />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("text-[11px] font-medium truncate", isActive ? "text-[#1677ff]" : isSelected ? "text-[#333]" : "text-[#555]")}>
                      {feature.materialName}
                    </span>
                    {hasBlockedSubs && !isSelected && <AlertTriangle className="h-3 w-3 text-[#d46b08] shrink-0" />}
                  </div>
                  <p className="text-[10px] text-[#bbb] font-mono mt-0.5 truncate">{feature.materialCode}</p>
                  {isSelected && selectedSub && (
                    <div className="mt-1 flex items-center gap-1 bg-[#f6ffed] border border-[#b7eb8f] rounded px-1.5 py-0.5">
                      <span className="text-[10px] text-[#389e0d] truncate">{selectedSub.materialName}</span>
                    </div>
                  )}
                  {!isSelected && <p className="text-[10px] text-[#bbb] mt-0.5">{feature.subItems?.length ?? 0} 个可选</p>}
                </div>
                {isActive && <ChevronRight className="h-3.5 w-3.5 text-[#4a90d9] shrink-0 mt-1" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* 右侧内容 */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {activeFeature ? (
          <>
            <div className="bg-white border-b border-[#e5e9ef] px-6 py-4 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#1a1a2e]">{activeFeature.materialName}</h2>
                  <p className="text-[12px] text-[#8c8c8c] mt-0.5 font-mono">{activeFeature.materialCode}</p>
                </div>
                {selections[activeFeature.id] && (
                  <div className="flex items-center gap-2 bg-[#f6ffed] border border-[#b7eb8f] rounded-lg px-3 py-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#52c41a]" />
                    <span className="text-[12px] text-[#389e0d]">
                      已选：{activeFeature.subItems?.find(s => s.id === selections[activeFeature.id])?.materialName}
                    </span>
                  </div>
                )}
              </div>
              <ActiveConstraintHints constraints={attributeConstraints} selections={selections} targetFeatureId={activeFeature.id} />
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid gap-3">
                {(activeFeature.subItems ?? []).map(sub => {
                  const attrStatus = constraintResult.get(sub.id) ?? "normal"
                  const isBasicBlocked = basicBlockedResult.get(sub.id) ?? false
                  const isBlocked = attrStatus === "blocked" || isBasicBlocked
                  const isAllowed = attrStatus === "allowed" && !isBasicBlocked
                  const isCurrentlySelected = selections[activeFeature.id] === sub.id
                  return (
                    <button
                      key={sub.id}
                      onClick={() => onSelect(activeFeature.id, sub.id)}
                      disabled={isBlocked}
                      className={cn(
                        "w-full text-left rounded-xl border-2 p-4 transition-all",
                        isCurrentlySelected
                          ? "border-[#4a90d9] bg-[#f0f7ff] shadow-sm"
                          : isBlocked
                            ? "border-[#ffccc7] bg-[#fff1f0] cursor-not-allowed opacity-70"
                            : isAllowed
                              ? "border-[#b7eb8f] bg-[#f6ffed] hover:border-[#52c41a] hover:shadow-sm cursor-pointer"
                              : "border-[#e5e9ef] bg-white hover:border-[#4a90d9] hover:shadow-sm cursor-pointer"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                          {isCurrentlySelected ? <CheckCircle2 className="h-5 w-5 text-[#4a90d9]" />
                            : isBlocked ? <Ban className="h-5 w-5 text-[#ff4d4f]" />
                              : isAllowed ? <CheckCircle2 className="h-5 w-5 text-[#52c41a]" />
                                : <Circle className="h-5 w-5 text-[#d9d9d9]" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={cn("text-[13px] font-medium", isBlocked ? "text-[#ff4d4f] line-through" : isCurrentlySelected ? "text-[#1677ff]" : "text-[#1a1a2e]")}>
                              {sub.materialName}
                            </span>
                            <span className="text-[11px] font-mono text-[#8c8c8c]">{sub.materialCode}</span>
                            {isAllowed && !isCurrentlySelected && <span className="text-[10px] bg-[#d9f7be] text-[#389e0d] px-1.5 py-0.5 rounded border border-[#b7eb8f]">规则允许</span>}
                            {isBlocked && <span className="text-[10px] bg-[#ffa39e]/30 text-[#cf1322] px-1.5 py-0.5 rounded border border-[#ffccc7]">约束禁止</span>}
                            {isCurrentlySelected && <span className="text-[10px] bg-[#e6f4ff] text-[#1677ff] px-1.5 py-0.5 rounded border border-[#91caff]">当前选配</span>}
                          </div>
                          {sub.specification && <p className="text-[11px] text-[#8c8c8c] mt-1">{sub.specification}</p>}
                          {(sub.attributes ?? []).length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {(sub.attributes ?? []).map(attr => (
                                <span key={attr.key} className="text-[10px] bg-[#fafafa] border border-[#e5e9ef] text-[#555] px-1.5 py-0.5 rounded">
                                  {attr.key}: {attr.value}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[12px] text-[#8c8c8c]">×{sub.quantity} {sub.unit}</span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
            <FeatureNavFooter features={featureItems} activeId={activeFeatureId} selections={selections} onNavigate={onNavigate} onFinish={onFinish} allSelected={allSelected} />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Info className="h-10 w-10 text-[#d9d9d9] mx-auto mb-3" />
              <p className="text-[14px] text-[#8c8c8c]">该超级BOM没有需要选配的特征类</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── 底部翻页导航 ───────────────────────────────────────────────────────────
function FeatureNavFooter({ features, activeId, selections, onNavigate, onFinish, allSelected }: {
  features: BOMChildItem[]; activeId: string; selections: SelectionMap
  onNavigate: (id: string) => void; onFinish: () => void; allSelected: boolean
}) {
  const idx = features.findIndex(f => f.id === activeId)
  const prev = idx > 0 ? features[idx - 1] : null
  const next = idx < features.length - 1 ? features[idx + 1] : null
  return (
    <div className="bg-white border-t border-[#e5e9ef] px-6 py-3 flex items-center justify-between shrink-0">
      <button onClick={() => prev && onNavigate(prev.id)} disabled={!prev}
        className={cn("flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-lg border transition-colors",
          prev ? "border-[#d9d9d9] text-[#555] hover:border-[#4a90d9] hover:text-[#4a90d9]" : "border-[#f0f0f0] text-[#d9d9d9] cursor-not-allowed")}>
        <ChevronLeft className="h-3.5 w-3.5" />{prev ? prev.materialName : "无上一项"}
      </button>
      <div className="text-[11px] text-[#8c8c8c]">{idx + 1} / {features.length}</div>
      {next ? (
        <button onClick={() => onNavigate(next.id)}
          className="flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-lg border border-[#d9d9d9] text-[#555] hover:border-[#4a90d9] hover:text-[#4a90d9] transition-colors">
          {next.materialName}<ChevronRight className="h-3.5 w-3.5" />
        </button>
      ) : (
        <button onClick={onFinish} disabled={!allSelected}
          className={cn("flex items-center gap-1.5 text-[12px] px-4 py-1.5 rounded-lg border transition-colors",
            allSelected ? "border-[#52c41a] bg-[#f6ffed] text-[#389e0d] hover:bg-[#d9f7be]" : "border-[#f0f0f0] text-[#d9d9d9] cursor-not-allowed")}>
          <PackageCheck className="h-3.5 w-3.5" />完成选配
        </button>
      )}
    </div>
  )
}

// ── 当前特征类受到哪些约束的提示 ─────────────────────────────────────────
function ActiveConstraintHints({ constraints, selections, targetFeatureId }: {
  constraints: AttributeConstraint[]; selections: SelectionMap; targetFeatureId: string
}) {
  const activeRules = constraints.filter(rule => {
    if (!rule.isActive) return false
    return rule.targets.some(t => t.featureId === targetFeatureId)
  })
  if (activeRules.length === 0) return null
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {activeRules.map(rule => (
        <div key={rule.id} className={cn(
          "flex items-center gap-1.5 text-[10px] px-2 py-1 rounded border",
          rule.effect === "仅允许" ? "bg-[#f6ffed] border-[#b7eb8f] text-[#389e0d]" : "bg-[#fff1f0] border-[#ffccc7] text-[#cf1322]"
        )}>
          <Info className="h-3 w-3 shrink-0" />
          <span>{rule.effect === "仅允许" ? "规则允许：" : "规则禁止："}{rule.name || rule.description || "约束规则生效"}</span>
        </div>
      ))}
    </div>
  )
}
