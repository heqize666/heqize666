"use client"

import { useState, useMemo } from "react"
import { ChevronLeft, CheckCircle2, RotateCcw, PackageCheck, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SuperBOMRecord, BOMChildItem } from "@/lib/super-bom-types"
import { OrderBOMPreviewPage } from "./order-bom-preview-page"
import type { FeatureSelection, OrderBOMItem } from "@/lib/order-bom-types"

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────
interface AttrConfigurePageProps {
  record: SuperBOMRecord
  onBack: () => void
  onFinish: (featureSelections: FeatureSelection[], bomItems: OrderBOMItem[]) => void
}

// featureId -> { attrKey -> selected value }
type SelectionMap = Record<string, Record<string, string>>

// ─────────────────────────────────────────────────────────────────────────────
// 工具函数
// ─────────────────────────────────────────────────────────────────────────────

/** 判断一个节点是否为选配料件 */
function isOptionItem(item: BOMChildItem): boolean {
  return (
    item.materialAttr === "选配料件" ||
    item.configAttr === "选配" ||
    // 有 attributes 且无 subItems 且不是配置类/特征类的叶节点
    (
      !!(item.attributes?.length) &&
      !(item.subItems?.length) &&
      item.materialAttr !== "配置类" &&
      item.materialAttr !== "特征类"
    )
  )
}

/** 判断一个节点是否为特征节点 */
function isFeatureItem(item: BOMChildItem): boolean {
  return item.materialAttr === "特征类"
}

/** 取特征节点下的选配料件叶节点 */
function getSelectableSubs(feature: BOMChildItem): BOMChildItem[] {
  return (feature.subItems ?? []).filter(isOptionItem)
}

/** 返回特征类下所有选配料件覆盖的属性键（保序去重） */
function collectAttrKeys(feature: BOMChildItem): string[] {
  const seen = new Set<string>()
  const keys: string[] = []
  for (const sub of getSelectableSubs(feature)) {
    for (const attr of sub.attributes ?? []) {
      if (!seen.has(attr.key)) { seen.add(attr.key); keys.push(attr.key) }
    }
  }
  return keys
}

/** 返回特征类下某属性键的所有不重复属性值（保序去重） */
function collectValuesForKey(feature: BOMChildItem, key: string): string[] {
  const seen = new Set<string>()
  const vals: string[] = []
  for (const sub of getSelectableSubs(feature)) {
    const attr = (sub.attributes ?? []).find(a => a.key === key)
    if (attr && !seen.has(attr.value)) { seen.add(attr.value); vals.push(attr.value) }
  }
  return vals
}

/**
 * 给定某特征组的已选属性值组合（attrKey->value），
 * 返回仍与该组合兼容的料件集合。
 * 兼容：料件的属性值包含所有已选键值对。
 */
function filterCompatibleSubs(
  feature: BOMChildItem,
  chosen: Record<string, string>,
): BOMChildItem[] {
  const entries = Object.entries(chosen).filter(([, v]) => v !== "")
  return getSelectableSubs(feature).filter(sub => {
    const attrMap = Object.fromEntries((sub.attributes ?? []).map(a => [a.key, a.value]))
    return entries.every(([k, v]) => attrMap[k] === v)
  })
}

/**
 * 给定已选属性值组合和目标属性键，判断某个属性值是否仍然可选
 * （即：去掉targetKey的条件后，存在至少一个料件包含该值）。
 */
function isValueAvailable(
  feature: BOMChildItem,
  chosen: Record<string, string>,
  targetKey: string,
  targetVal: string,
): boolean {
  const otherChosen = Object.fromEntries(
    Object.entries(chosen).filter(([k]) => k !== targetKey)
  )
  const candidates = filterCompatibleSubs(feature, otherChosen)
  return candidates.some(sub => {
    const attr = (sub.attributes ?? []).find(a => a.key === targetKey)
    return attr?.value === targetVal
  })
}


/**
 * 递归遍历 BOM 树，收集所有特征节点（materialAttr === "特征类"）且含有选配料件的节点。
 * 支持多层嵌套：配置项 → 特征节点 → 选配料件，或 配置项 → 配置项 → 特征节点 → 选配料件
 */
function collectFeatureNodes(items: BOMChildItem[]): BOMChildItem[] {
  const result: BOMChildItem[] = []
  for (const item of items) {
    if (isFeatureItem(item)) {
      if (getSelectableSubs(item).length > 0) result.push(item)
      // 特征节点下不应再有嵌套特征节点，但若有则递归（防御性）
      if (item.subItems?.length) result.push(...collectFeatureNodes(item.subItems))
    } else if (item.subItems && item.subItems.length > 0) {
      // 配置项：递归进入
      result.push(...collectFeatureNodes(item.subItems))
    }
  }
  return result
}

// ─────────────────────────────────────────────────────────────────────────────
// 主组件
// ─────────────────────────────────────────────────────────────────────────────
export function AttrConfigurePage({ record, onBack, onFinish }: AttrConfigurePageProps) {
  const featureItems = useMemo(() =>
    collectFeatureNodes(record.bomItems), [record.bomItems])

  // featureId -> { attrKey -> selected value }
  const [selections, setSelections] = useState<SelectionMap>({})

  // 展开状态：默认第一张展开，其余收起
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(featureItems.length > 0 ? [featureItems[0].id] : [])
  )
  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  /** 切换某特征组某属性键的选值（再次点击同值则取消），完成后自动展开下一未完成项 */
  const selectValue = (featId: string, key: string, val: string) => {
    setSelections(prev => {
      const cur = prev[featId] ?? {}
      const already = cur[key] === val
      const next = { ...prev, [featId]: { ...cur, [key]: already ? "" : val } }

      // 判断当前特征项是否刚完成选配
      const feat = featureItems.find(f => f.id === featId)
      if (feat && !already) {
        const newChosen = next[featId]
        const attrKeys = collectAttrKeys(feat)
        const allChosen = attrKeys.length > 0 && attrKeys.every(k => (newChosen[k] ?? "") !== "")
        if (allChosen) {
          // 自动展开下一个未完成的特征项
          const currentIdx = featureItems.findIndex(f => f.id === featId)
          const nextFeat = featureItems.slice(currentIdx + 1).find(f => {
            const fc = next[f.id] ?? {}
            const fKeys = collectAttrKeys(f)
            return !fKeys.every(k => (fc[k] ?? "") !== "")
          })
          if (nextFeat) {
            setExpandedIds(ids => {
              const newIds = new Set(ids)
              newIds.delete(featId)
              newIds.add(nextFeat.id)
              return newIds
            })
          }
        }
      }

      return next
    })
  }

  const resetFeat = (featId: string) => {
    setSelections(prev => { const n = { ...prev }; delete n[featId]; return n })
  }

  // 各特征组实际生效的候选列表（当所有属性键都有选值时的过滤结果，否则为 null）
  const candidatesMap = useMemo(() =>
    Object.fromEntries(
      featureItems.map(feat => {
        const chosen = selections[feat.id] ?? {}
        const attrKeys = collectAttrKeys(feat)
        const allKeysChosen = attrKeys.length > 0 && attrKeys.every(k => (chosen[k] ?? "") !== "")
        return [feat.id, allKeysChosen ? filterCompatibleSubs(feat, chosen) : null]
      })
    ), [featureItems, selections])

  // 已完成：candidatesMap 中该特征组有至少 1 个候选结果
  const doneCount = featureItems.filter(f => {
    const candidates = candidatesMap[f.id]
    return !!candidates && candidates.length >= 1
  }).length
  const totalCount = featureItems.length
  const allDone = doneCount === totalCount && totalCount > 0

  // featureId -> subId[]，所有匹配的候选料件都保留
  const legacySelections = useMemo(() =>
    Object.fromEntries(
      featureItems
        .filter(f => {
          const candidates = candidatesMap[f.id]
          return !!candidates && candidates.length >= 1
        })
        .map(f => [f.id, (candidatesMap[f.id] ?? []).map(s => s.id)])
    ), [featureItems, candidatesMap])

  const [showPreview, setShowPreview] = useState(false)

  if (showPreview) {
    return (
      <OrderBOMPreviewPage
        record={record}
        selections={legacySelections}
        onBack={() => setShowPreview(false)}
        onConfirm={(featureSelections, bomItems) => onFinish(featureSelections, bomItems)}
      />
    )
  }

  if (featureItems.length === 0) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center gap-3 text-[#8c8c8c]">
        <PackageCheck className="h-10 w-10 text-[#d9d9d9]" />
        <p className="text-sm">该BOM无需选配</p>
        <button onClick={onBack} className="text-xs text-[#1677ff] hover:underline">返回列表</button>
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[#f4f6fa]">

      {/* ── 顶部工具栏 ── */}
      <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-[#e8eaed] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex items-center gap-1 text-[13px] text-[#555] hover:text-[#1677ff] transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            返回
          </button>
          <div className="w-px h-4 bg-[#e5e9ef]" />
          <span className="text-[13px] font-semibold text-[#1a1a1a]">{record.productName}</span>
          <span className="text-[11px] text-[#8c8c8c]">{record.bomCode}</span>
          <span className="text-[11px] text-[#8c8c8c]">共 {totalCount} 个配置项</span>
          <span className={cn("text-[11px] font-semibold", allDone ? "text-[#52c41a]" : "text-[#1677ff]")}>
            已选 {doneCount} / {totalCount}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {Object.keys(selections).length > 0 && (
            <button
              onClick={() => setSelections({})}
              className="flex items-center gap-1 text-[12px] text-[#8c8c8c] hover:text-[#ff4d4f] border border-[#e5e9ef] rounded px-2.5 py-1 hover:border-[#ff4d4f] transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              重置
            </button>
          )}
          <button
            onClick={() => setShowPreview(true)}
            className="flex items-center gap-1.5 text-[12px] font-medium px-4 py-1.5 rounded transition-colors bg-[#1677ff] text-white hover:bg-[#0958d9]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            生成订单BOM
          </button>
        </div>
      </div>

      {/* ── 进度条 ── */}
      <div className="h-[3px] bg-[#e8eaed] shrink-0">
        <div
          className="h-full bg-[#1677ff] transition-all duration-500"
          style={{ width: totalCount > 0 ? `${(doneCount / totalCount) * 100}%` : "0%" }}
        />
      </div>

      {/* ── 主内容：各特征组竖向堆叠，带滚动 ── */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-3">
        {featureItems.map((feat, fi) => {
          const attrKeys = collectAttrKeys(feat)
          const chosen = selections[feat.id] ?? {}
          const candidates = candidatesMap[feat.id]
          const isDone = !!candidates && candidates.length >= 1
          const isExpanded = expandedIds.has(feat.id)

          return (
            <div key={feat.id} className="bg-white rounded-lg border border-[#e0e4ec] overflow-hidden shadow-sm">

              {/* 特征组标题栏 — 可点击展开/收起 */}
              <button
                type="button"
                onClick={() => toggleExpand(feat.id)}
                className={cn(
                  "w-full flex items-center justify-between px-5 py-3.5 text-left transition-colors",
                  isDone ? "bg-[#1677ff] hover:bg-[#0958d9]" : "bg-[#1d2d5a] hover:bg-[#243460]"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 w-6 h-6 rounded bg-white/20 text-white text-[12px] font-bold flex items-center justify-center">
                    {fi + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-white truncate">{feat.materialName}</div>
                    <div className="text-[11px] text-white/50 truncate mt-0.5">{feat.materialCode}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isDone && candidates ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-white/90" />
                      {candidates.length === 1 ? (
                        <>
                          <span className="text-[12px] text-white font-medium truncate max-w-[220px]">
                            {candidates[0].materialName}
                          </span>
                          <span className="text-[11px] text-white/60 font-mono">{candidates[0].materialCode}</span>
                        </>
                      ) : (
                        <span className="text-[12px] text-white font-medium">
                          已匹配 {candidates.length} 条结果
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); resetFeat(feat.id) }}
                        className="text-[11px] text-white/60 hover:text-white underline ml-1"
                      >
                        重选
                      </button>
                    </>
                  ) : (
                    <span className="text-[12px] text-white/60">
                      {getSelectableSubs(feat).length} 个选项
                    </span>
                  )}
                  <ChevronDown className={cn(
                    "h-4 w-4 text-white/60 transition-transform duration-200 ml-1",
                    isExpanded && "rotate-180"
                  )} />
                </div>
              </button>

              {/* 属性行列表：展开时显示，参考订单BOM选配样式 */}
              {isExpanded && (
                <div>
                  {/* 列头 */}
                  <div className="flex border-b border-[#e8eaed] bg-[#f7f8fa]">
                    <div className="w-36 shrink-0 px-5 py-2.5 text-[12px] font-medium text-[#8c8c8c] border-r border-[#e8eaed]">
                      属性项
                    </div>
                    <div className="flex-1 px-5 py-2.5 text-[12px] font-medium text-[#8c8c8c]">
                      选配项
                    </div>
                  </div>

                  {/* 属性行 */}
                  {attrKeys.map((key, ki) => {
                    const vals = collectValuesForKey(feat, key)
                    const selectedVal = chosen[key] ?? ""

                    return (
                      <div
                        key={key}
                        className={cn(
                          "flex items-center border-b border-[#edf0f5] last:border-b-0",
                          ki % 2 === 1 ? "bg-[#fafbfc]" : "bg-white"
                        )}
                      >
                        {/* 属性键名 */}
                        <div className="w-36 shrink-0 px-5 py-3.5 border-r border-[#e8eaed] self-stretch flex items-center">
                          <span className="text-[13px] font-medium text-[#333]">{key}</span>
                        </div>

                        {/* 单选按钮组 */}
                        <div className="flex-1 px-5 py-3.5 flex flex-wrap gap-x-8 gap-y-2">
                          {vals.map(val => {
                            const isSelected = selectedVal === val
                            const available = isValueAvailable(feat, chosen, key, val)
                            const isDisabled = !available && !isSelected

                            return (
                              <button
                                key={val}
                                type="button"
                                disabled={isDisabled}
                                onClick={() => selectValue(feat.id, key, val)}
                                className={cn(
                                  "flex items-center gap-2 text-[13px] transition-colors select-none",
                                  isDisabled
                                    ? "cursor-not-allowed opacity-30"
                                    : "cursor-pointer hover:text-[#1677ff]",
                                  isSelected ? "text-[#1677ff] font-medium" : "text-[#1a1a1a]"
                                )}
                              >
                                <div className={cn(
                                  "w-[17px] h-[17px] shrink-0 rounded-full border-2 flex items-center justify-center transition-all",
                                  isSelected
                                    ? "border-[#1677ff] bg-[#1677ff]"
                                    : isDisabled
                                      ? "border-[#d9d9d9]"
                                      : "border-[#b0b8c8] hover:border-[#1677ff]"
                                )}>
                                  {isSelected && (
                                    <div className="w-[6px] h-[6px] rounded-full bg-white" />
                                  )}
                                </div>
                                <span>{val}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}

                  {/* 匹配结果行 */}
                  <div className="flex items-center bg-[#f7f8fa] border-t border-[#dde1e9]">
                    <div className="w-36 shrink-0 px-5 py-3 border-r border-[#e8eaed] self-stretch flex items-center">
                      <span className="text-[12px] font-medium text-[#8c8c8c]">匹配结果</span>
                    </div>
                    <div className="flex-1 px-5 py-3">
                      {candidates && candidates.length >= 1 ? (
                        <div className="flex flex-col gap-1">
                          {candidates.length > 1 && (
                            <span className="text-[11px] text-[#52c41a] mb-0.5">
                              共匹配 {candidates.length} 条结果，全部保留
                            </span>
                          )}
                          {candidates.map(sub => (
                            <div key={sub.id} className="flex items-center gap-2">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#52c41a] shrink-0" />
                              <span className="text-[13px] font-semibold text-[#389e0d]">{sub.materialName}</span>
                              <span className="text-[12px] text-[#8c8c8c] font-mono">{sub.materialCode}</span>
                            </div>
                          ))}
                        </div>
                      ) : candidates && candidates.length === 0 ? (
                        <span className="text-[12px] text-[#ff4d4f]">无匹配选项，请重新选择</span>
                      ) : (
                        <span className="text-[12px] text-[#bbb]">请选择属性值完成配置</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* ── 底部操作栏（始终显示） ── */}
      <div className={cn(
        "shrink-0 flex items-center justify-between px-5 py-3 border-t transition-colors",
        allDone ? "bg-[#f6ffed] border-[#b7eb8f]" : "bg-white border-[#e8eaed]"
      )}>
        <div className="flex items-center gap-2">
          {allDone ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-[#52c41a]" />
              <span className="text-[13px] font-medium text-[#389e0d]">所有配置项已选配完成</span>
              <span className="text-[12px] text-[#8c8c8c]">共 {totalCount} 项</span>
            </>
          ) : doneCount > 0 ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-[#1677ff]" />
              <span className="text-[13px] font-medium text-[#1677ff]">
                已选配 {doneCount} / {totalCount} 项
              </span>
              <span className="text-[12px] text-[#8c8c8c]">未选配的特征项将在订单BOM中移除</span>
            </>
          ) : (
            <span className="text-[13px] text-[#8c8c8c]">可跳过选配直接生成，未选配特征���将在订单BOM中移除</span>
          )}
        </div>
        <button
          onClick={() => setShowPreview(true)}
          className={cn(
            "flex items-center gap-1.5 text-[12px] font-semibold px-5 py-2 rounded transition-colors text-white",
            allDone ? "bg-[#52c41a] hover:bg-[#389e0d]" : "bg-[#1677ff] hover:bg-[#0958d9]"
          )}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          生成订单BOM
        </button>
      </div>
    </div>
  )
}
