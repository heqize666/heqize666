"use client"

import { useState, useMemo } from "react"
import { Check, ChevronRight, ChevronLeft, ChevronDown, AlertCircle, Info, Package, CheckCircle2, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useSuperBOMStore } from "@/lib/super-bom-store"
import { useOrderBOMStore } from "@/lib/order-bom-store"
import type { SuperBOMRecord, BOMChildItem, ConfigConstraint, AttributeConstraint } from "@/lib/super-bom-types"
import type { FeatureSelection, OrderBOMItem } from "@/lib/order-bom-types"

// ─── 步骤定义 ──────────────────────────────────────────────────────
const STEPS = [
  { key: 1, label: "选择超级BOM" },
  { key: 2, label: "填写项目信息" },
  { key: 3, label: "特征项选配" },
  { key: 4, label: "结构预览" },
  { key: 5, label: "提交审批" },
]

// ─── 约束校验 ──────────────────────────────────────────────────────
function validateConstraints(
  constraints: ConfigConstraint[],
  selections: Record<string, string[]>,
  bomItems?: BOMChildItem[],
): string[] {
  const errors: string[] = []
  const selectedFeatureIds = new Set(Object.keys(selections))
  const allSubIds = new Set(Object.values(selections).flat())
  const selectedSubCodes = new Set(
    (bomItems ? bomItems.flatMap(i => i.subItems ?? []) : [])
      .filter(s => allSubIds.has(s.id))
      .map(s => s.materialCode)
  )
  const isSubSelected = (codeOrId: string) =>
    selectedSubCodes.has(codeOrId) || allSubIds.has(codeOrId)

  for (const c of constraints) {
    if (!c.isActive) continue
    if (c.type === "互斥") {
      if (isSubSelected(c.sourceItemId) && isSubSelected(c.targetItemId)) {
        errors.push(`互斥冲突：「${c.sourceItemName}」与「${c.targetItemName}」不能同时选配`)
      }
    }
    if (c.type === "依赖") {
      if (isSubSelected(c.sourceItemId) && !isSubSelected(c.targetItemId)) {
        errors.push(`依赖缺失：选配「${c.sourceItemName}」时必须同时选配「${c.targetItemName}」`)
      }
    }
    if (c.type === "必选") {
      const directMatch = selectedFeatureIds.has(c.featureItemId)
      const featureItem = bomItems?.find(
        b => b.id === c.featureItemId || b.materialName === c.featureItemName || b.materialCode === c.featureItemId
      )
      const indirectMatch = featureItem ? selectedFeatureIds.has(featureItem.id) : false
      if (!directMatch && !indirectMatch) {
        errors.push(`必选未填：「${c.featureItemName}」特征项为必选项，请选配`)
      }
    }
  }
  return errors
}

// ─── 生成订单BOM条目 ───────────────────────────────────────────────
function buildOrderBOMItems(
  superBOM: SuperBOMRecord,
  selections: Record<string, string[]>,
  projectNo: string
): OrderBOMItem[] {
  const result: OrderBOMItem[] = []
  const topId = "top"
  const configId = "config"

  result.push({
    id: topId, parentId: null, level: 0,
    materialCode: projectNo,
    materialName: `订单BOM（${projectNo}）`,
    qty: 1, unit: "台", materialAttr: "配置类", source: "固定",
  })
  result.push({
    id: configId, parentId: topId, level: 1,
    materialCode: superBOM.parentMaterialCode,
    materialName: superBOM.parentMaterialName,
    qty: 1, unit: "台", materialAttr: superBOM.parentMaterialAttr, source: "固定",
  })

  function processItems(items: BOMChildItem[], parentId: string, level: number) {
    items.forEach(item => {
      if (item.materialAttr === "特征类") {
        const selectedSubIds = selections[item.id] ?? []
        selectedSubIds.forEach(subId => {
          const sub = item.subItems?.find(s => s.id === subId || s.materialCode === subId)
          if (sub) {
            result.push({
              id: `sel-${sub.id}`, parentId, level,
              materialCode: sub.materialCode, materialName: sub.materialName,
              specification: sub.specification, qty: sub.quantity, unit: sub.unit,
              materialAttr: sub.materialAttr, source: "选配",
            })
          }
        })
      } else if (item.subItems && item.subItems.length > 0) {
        const nodeId = `node-${item.id}`
        result.push({
          id: nodeId, parentId, level,
          materialCode: item.materialCode, materialName: item.materialName,
          specification: item.specification, qty: item.quantity, unit: item.unit,
          materialAttr: item.materialAttr, source: "固定",
        })
        processItems(item.subItems, nodeId, level + 1)
      } else {
        result.push({
          id: `fixed-${item.id}`, parentId, level,
          materialCode: item.materialCode, materialName: item.materialName,
          specification: item.specification, qty: item.quantity, unit: item.unit,
          materialAttr: item.materialAttr, source: "固定",
        })
      }
    })
  }

  processItems(superBOM.bomItems, configId, 2)
  return result
}

// ─── 属性选配工具函数（与 attr-configure-page 一致） ────────────────

function isOptionItem(item: BOMChildItem): boolean {
  return (
    item.materialAttr === "选配料件" ||
    item.configAttr === "选配" ||
    (
      !!(item.attributes?.length) &&
      !(item.subItems?.length) &&
      item.materialAttr !== "配置类" &&
      item.materialAttr !== "特征类"
    )
  )
}

function getSelectableSubs(feature: BOMChildItem): BOMChildItem[] {
  return (feature.subItems ?? []).filter(isOptionItem)
}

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

function collectValuesForKey(feature: BOMChildItem, key: string): string[] {
  const seen = new Set<string>()
  const vals: string[] = []
  for (const sub of getSelectableSubs(feature)) {
    const attr = (sub.attributes ?? []).find(a => a.key === key)
    if (attr && !seen.has(attr.value)) { seen.add(attr.value); vals.push(attr.value) }
  }
  return vals
}

function filterCompatibleSubs(feature: BOMChildItem, chosen: Record<string, string>): BOMChildItem[] {
  const entries = Object.entries(chosen).filter(([, v]) => v !== "")
  return getSelectableSubs(feature).filter(sub => {
    const attrMap = Object.fromEntries((sub.attributes ?? []).map(a => [a.key, a.value]))
    return entries.every(([k, v]) => attrMap[k] === v)
  })
}

function isValueAvailable(
  feature: BOMChildItem,
  chosen: Record<string, string>,
  targetKey: string,
  targetVal: string,
): boolean {
  const otherChosen = Object.fromEntries(Object.entries(chosen).filter(([k]) => k !== targetKey))
  const candidates = filterCompatibleSubs(feature, otherChosen)
  return candidates.some(sub => (sub.attributes ?? []).find(a => a.key === targetKey)?.value === targetVal)
}


function collectFeatureNodes(items: BOMChildItem[]): BOMChildItem[] {
  const result: BOMChildItem[] = []
  for (const item of items) {
    if (item.materialAttr === "特征类") {
      if (getSelectableSubs(item).length > 0) result.push(item)
      if (item.subItems?.length) result.push(...collectFeatureNodes(item.subItems))
    } else if (item.subItems && item.subItems.length > 0) {
      result.push(...collectFeatureNodes(item.subItems))
    }
  }
  return result
}

// ─── 步骤1：选择超级BOM ────────────────────────────────────────────
function Step1SelectSuperBOM({
  onSelect, selected,
}: {
  onSelect: (r: SuperBOMRecord) => void
  selected: SuperBOMRecord | null
}) {
  const { records } = useSuperBOMStore()
  const published = records.filter(r => r.status === "已发布")
  const [keyword, setKeyword] = useState("")
  const [filterCat, setFilterCat] = useState("all")
  const cats = [...new Set(published.map(r => r.categoryName))]
  const filtered = published.filter(r => {
    if (filterCat !== "all" && r.categoryName !== filterCat) return false
    if (keyword) {
      const q = keyword.toLowerCase()
      return r.productName.toLowerCase().includes(q) || r.bomCode.toLowerCase().includes(q)
    }
    return true
  })

  return (
    <div className="space-y-4">
      <div className="bg-[#e6f4ff] border border-[#91caff] rounded-lg p-3 flex gap-2 text-xs text-[#0958d9]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>请选择一个已发布的超级BOM模板作为选配基础，选配完成后系统将自动生成订单BOM结构。</span>
      </div>
      <div className="flex gap-3">
        <input
          value={keyword}
          onChange={e => setKeyword(e.target.value)}
          placeholder="搜索超级BOM名称或编码"
          className="flex-1 h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff]"
        />
        <select
          value={filterCat}
          onChange={e => setFilterCat(e.target.value)}
          className="h-8 px-3 text-xs border border-[#d9d9d9] rounded bg-white outline-none focus:border-[#1677ff]"
        >
          <option value="all">全部分类</option>
          {cats.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div className="border border-[#e8e8e8] rounded-lg overflow-hidden overflow-y-auto" style={{ maxHeight: "calc(100vh - 420px)" }}>
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#bbb]">暂无已发布的超级BOM</div>
        ) : filtered.map(r => {
          const isSelected = selected?.id === r.id
          return (
            <div
              key={r.id}
              onClick={() => onSelect(r)}
              className={cn(
                "flex items-center gap-3 px-4 py-3.5 border-b border-[#f0f0f0] last:border-0 cursor-pointer transition-colors",
                isSelected ? "bg-[#e6f4ff] border-l-4 border-l-[#1677ff]" : "hover:bg-[#f5f7fa]"
              )}
            >
              <div className={cn(
                "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                isSelected ? "border-[#1677ff] bg-[#1677ff]" : "border-[#d9d9d9]"
              )}>
                {isSelected && <Check className="w-2.5 h-2.5 text-white" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#262626] truncate">{r.productName}</span>
                  <span className="text-[10px] px-1.5 bg-[#f6ffed] text-[#52c41a] rounded">{r.status}</span>
                </div>
                <div className="text-[11px] text-[#8c8c8c] mt-0.5 flex items-center gap-2">
                  <span className="font-mono">{r.bomCode}</span>
                  <span className="text-[#d9d9d9]">|</span>
                  <span>{r.categoryName}</span>
                  <span className="text-[#d9d9d9]">|</span>
                  <span>{r.currentVersion}</span>
                  <span className="text-[#d9d9d9]">|</span>
                  <span>{r.bomItems.length} 个子项，{r.constraints.length} 条约束</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── 步骤2：填写项目信息 ───────────────────────────────────────────
interface ProjectInfo {
  projectNo: string
  orderNo: string
  businessUnit: string
  createdBy: string
  remark: string
}

function Step2ProjectInfo({
  data, onChange, errors,
}: {
  data: ProjectInfo
  onChange: (d: Partial<ProjectInfo>) => void
  errors: Partial<Record<keyof ProjectInfo, string>>
}) {
  return (
    <div className="space-y-5 max-w-2xl">
      <div className="bg-[#fffbe6] border border-[#ffe58f] rounded-lg p-3 flex gap-2 text-xs text-[#874d00]">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>项目号为必填项，将作为订单BOM顶级节点编码；订单号选填，用于关联销售订单。</span>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-[#555] mb-1.5">项目号 <span className="text-red-500">*</span></label>
          <input
            value={data.projectNo}
            onChange={e => onChange({ projectNo: e.target.value })}
            placeholder="如：PRJ-2026-001"
            className={cn("w-full h-9 px-3 text-sm border rounded outline-none focus:border-[#1677ff] transition-colors", errors.projectNo ? "border-red-400" : "border-[#d9d9d9]")}
          />
          {errors.projectNo && <p className="text-[11px] text-red-500 mt-0.5">{errors.projectNo}</p>}
        </div>
        <div>
          <label className="block text-xs text-[#555] mb-1.5">订单号</label>
          <input
            value={data.orderNo}
            onChange={e => onChange({ orderNo: e.target.value })}
            placeholder="如：SO-2026-10001"
            className="w-full h-9 px-3 text-sm border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs text-[#555] mb-1.5">事业部 <span className="text-red-500">*</span></label>
          <select
            value={data.businessUnit}
            onChange={e => onChange({ businessUnit: e.target.value })}
            className={cn("w-full h-9 px-3 text-sm border rounded outline-none focus:border-[#1677ff] bg-white", errors.businessUnit ? "border-red-400" : "border-[#d9d9d9]")}
          >
            <option value="">请选择</option>
            <option value="光伏事业部">光伏事业部</option>
            <option value="储能事业部">储能事业部</option>
            <option value="电气事业部">电气事业部</option>
            <option value="机械事业部">机械事业部</option>
          </select>
          {errors.businessUnit && <p className="text-[11px] text-red-500 mt-0.5">{errors.businessUnit}</p>}
        </div>
        <div>
          <label className="block text-xs text-[#555] mb-1.5">创建人 <span className="text-red-500">*</span></label>
          <input
            value={data.createdBy}
            onChange={e => onChange({ createdBy: e.target.value })}
            placeholder="请输入创建人姓名"
            className={cn("w-full h-9 px-3 text-sm border rounded outline-none focus:border-[#1677ff] transition-colors", errors.createdBy ? "border-red-400" : "border-[#d9d9d9]")}
          />
          {errors.createdBy && <p className="text-[11px] text-red-500 mt-0.5">{errors.createdBy}</p>}
        </div>
        <div className="col-span-2">
          <label className="block text-xs text-[#555] mb-1.5">备注</label>
          <textarea
            value={data.remark}
            onChange={e => onChange({ remark: e.target.value })}
            rows={2}
            placeholder="选填，客户要求或特殊说明..."
            className="w-full px-3 py-2 text-sm border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] resize-none transition-colors"
          />
        </div>
      </div>
    </div>
  )
}

// ─── 步骤3：特征项选配（属性键行×属性值列，与超级BOM属性选配一致） ───
// attrSelections: featureId -> { attrKey -> selectedValue }
function Step3FeatureSelection({
  superBOM,
  attrSelections,
  onAttrChange,
  onAttrReset,
  constraintErrors,
}: {
  superBOM: SuperBOMRecord
  attrSelections: Record<string, Record<string, string>>
  onAttrChange: (featId: string, key: string, val: string) => void
  onAttrReset: (featId: string) => void
  constraintErrors: string[]
}) {
  const featureItems = useMemo(() => collectFeatureNodes(superBOM.bomItems), [superBOM])
  const [constraintPanelOpen, setConstraintPanelOpen] = useState(false)

  // 各特征组实际生效的候选列表（所有属性键都有选值时计算，否则 null）
  const candidatesMap = useMemo(() =>
    Object.fromEntries(
      featureItems.map(feat => {
        const chosen = attrSelections[feat.id] ?? {}
        const keys = collectAttrKeys(feat)
        const allKeysChosen = keys.length > 0 && keys.every(k => (chosen[k] ?? "") !== "")
        return [feat.id, allKeysChosen ? filterCompatibleSubs(feat, chosen) : null]
      })
    ), [featureItems, attrSelections])

  // 已完成：候选列表非null且有至少1条结果
  const doneCount = featureItems.filter(f => {
    const c = candidatesMap[f.id]
    return !!c && c.length >= 1
  }).length
  const activeAttrConstraints = (superBOM.attributeConstraints ?? []).filter(ac => ac.isActive)

  if (featureItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-[#8c8c8c]">
        <Package className="h-10 w-10 text-[#d9d9d9]" />
        <p className="text-sm">该超级BOM暂无特征类选配项</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 约束校验错误横幅 */}
      {constraintErrors.length > 0 && (
        <div className="bg-[#fff1f0] border border-[#ffccc7] rounded-lg px-4 py-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#cf1322]">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            约束校验不通过，请修正以下问题：
          </div>
          {constraintErrors.map((e, i) => (
            <p key={i} className="text-xs text-[#ff4d4f] ml-5">{e}</p>
          ))}
        </div>
      )}

      {/* 汇总行 */}
      <div className="flex items-center gap-2 text-xs text-[#595959]">
        <span>共 <span className="font-medium text-[#262626]">{featureItems.length}</span> 个特征项</span>
        <span className="text-[#d9d9d9]">|</span>
        <span className={cn("font-semibold", doneCount === featureItems.length ? "text-[#52c41a]" : "text-[#1677ff]")}>
          {doneCount} / {featureItems.length}
        </span>
        <span>已选配</span>
        <span className="text-[#8c8c8c]">（未选配的特征项将在订单BOM中移除）</span>
        {activeAttrConstraints.length > 0 && (
          <button
            type="button"
            onClick={() => setConstraintPanelOpen(v => !v)}
            className="ml-1 flex items-center gap-1 text-[#8c8c8c] hover:text-[#1677ff] transition-colors"
          >
            <Info className="w-3 h-3" />
            <span>含 {activeAttrConstraints.length} 条属性约束规则，选配时实时生效</span>
            <ChevronDown className={cn("w-3 h-3 transition-transform", constraintPanelOpen && "rotate-180")} />
          </button>
        )}
      </div>

      {/* 属性约束展开面板 */}
      {constraintPanelOpen && activeAttrConstraints.length > 0 && (
        <div className="border border-[#e8e8e8] rounded-lg overflow-hidden text-xs">
          <div className="bg-[#fafafa] px-3 py-2 border-b border-[#f0f0f0] flex items-center gap-1.5 text-[#595959] font-medium">
            <Info className="w-3.5 h-3.5 text-[#1677ff]" />
            属性约束规则一览（共 {activeAttrConstraints.length} 条）
          </div>
          <div className="divide-y divide-[#f5f5f5]">
            {activeAttrConstraints.map(ac => (
              <div key={ac.id} className="flex items-start gap-3 px-3 py-2.5">
                <span className={cn(
                  "shrink-0 px-1.5 py-0.5 rounded border font-medium leading-none mt-0.5",
                  ac.effect === "仅允许" ? "bg-[#f6ffed] border-[#b7eb8f] text-[#389e0d]" : "bg-[#fff1f0] border-[#ffccc7] text-[#cf1322]"
                )}>{ac.effect}</span>
                <div className="flex-1 text-[#595959]">
                  当 <span className="text-[#1677ff] font-mono">{ac.condFeatureCode}</span> 中选了
                  <span className="mx-1 px-1 bg-[#f0f7ff] rounded text-[#1677ff]">{ac.condAttrKey}={ac.condAttrValue}</span>
                  的物料，则 <span className="text-[#1677ff] font-mono">{ac.tgtFeatureCode}</span>
                  <span className={cn("mx-0.5 font-medium", ac.effect === "仅允许" ? "text-[#389e0d]" : "text-[#cf1322]")}>{ac.effect}</span>
                  <span className="mx-1 px-1 bg-[#f0f7ff] rounded text-[#1677ff]">{ac.tgtAttrKey}={ac.tgtAttrValue}</span>的物料
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 特征组卡片：行=属性键，列=属性值 */}
      <div className="space-y-4">
        {featureItems.map((feat, fi) => {
          const attrKeys = collectAttrKeys(feat)
          const chosen = attrSelections[feat.id] ?? {}
          const candidates = candidatesMap[feat.id]
          const isDone = !!candidates && candidates.length >= 1

          return (
            <div key={feat.id} className="bg-white rounded-lg border border-[#e0e4ec] overflow-hidden shadow-sm">
              {/* 特征组标题栏 */}
              <div className={cn(
                "flex items-center justify-between px-4 py-3",
                isDone ? "bg-[#1677ff]" : "bg-[#1d2d5a]"
              )}>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 w-5 h-5 rounded bg-white/20 text-white text-[11px] font-bold flex items-center justify-center">
                    {fi + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-white truncate">{feat.materialName}</div>
                    <div className="text-[10px] text-white/50 truncate mt-0.5">{feat.materialCode}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isDone && candidates ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-white/80" />
                      {candidates.length === 1 ? (
                        <>
                          <span className="text-[11px] text-white font-medium truncate max-w-[200px]">
                            {candidates[0].materialName}
                          </span>
                          <span className="text-[10px] text-white/50 font-mono">{candidates[0].materialCode}</span>
                        </>
                      ) : (
                        <span className="text-[11px] text-white font-medium">
                          已匹配 {candidates.length} 条结果
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onAttrReset(feat.id)}
                        className="text-[10px] text-white/55 hover:text-white underline ml-1"
                      >
                        重选
                      </button>
                    </>
                  ) : (
                    <span className="text-[10px] text-white/50">
                      {getSelectableSubs(feat).length} 个选项
                    </span>
                  )}
                </div>
              </div>

              {/* 属性表格：行=属性键，列=属性值（带单选框） */}
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#f4f6fa] border-b border-[#e8eaed]">
                    <th className="text-left text-[11px] font-medium text-[#888] py-2.5 px-4 w-32 min-w-[100px] border-r border-[#e8eaed] whitespace-nowrap">
                      属性项
                    </th>
                    <th className="text-left text-[11px] font-medium text-[#888] py-2.5 px-4">
                      选配项
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {attrKeys.map((key, ki) => {
                    const vals = collectValuesForKey(feat, key)
                    const selectedVal = chosen[key] ?? ""

                    return (
                      <tr
                        key={key}
                        className={cn(
                          "border-b border-[#edf0f5] last:border-b-0",
                          ki % 2 === 1 ? "bg-[#fafbfc]" : "bg-white"
                        )}
                      >
                        <td className="py-3 px-4 align-middle border-r border-[#e8eaed] whitespace-nowrap">
                          <span className="text-[13px] font-medium text-[#333]">{key}</span>
                        </td>
                        <td className="py-3 px-3 align-middle">
                          <div className="flex flex-wrap gap-x-6 gap-y-2">
                            {vals.map(val => {
                              const isSelected = selectedVal === val
                              const available = isValueAvailable(feat, chosen, key, val)
                              const isDisabled = !available && !isSelected

                              return (
                                <button
                                  key={val}
                                  type="button"
                                  disabled={isDisabled}
                                  onClick={() => onAttrChange(feat.id, key, val)}
                                  className={cn(
                                    "flex items-center gap-2 text-[13px] transition-colors select-none",
                                    isDisabled ? "cursor-not-allowed opacity-35" : "cursor-pointer hover:text-[#1677ff]",
                                    isSelected ? "text-[#1677ff] font-medium" : "text-[#1a1a1a]"
                                  )}
                                >
                                  <div className={cn(
                                    "w-[17px] h-[17px] shrink-0 rounded-full border-2 flex items-center justify-center transition-all",
                                    isSelected ? "border-[#1677ff] bg-[#1677ff]"
                                      : isDisabled ? "border-[#e0e0e0]"
                                      : "border-[#b0b8c8]"
                                  )}>
                                    {isSelected && <div className="w-[6px] h-[6px] rounded-full bg-white" />}
                                  </div>
                                  <span>{val}</span>
                                </button>
                              )
                            })}
                          </div>
                        </td>
                      </tr>
                    )
                  })}

                  {/* 匹配结果行 */}
                  <tr className="bg-[#f4f6fa] border-t border-[#dde1e9]">
                    <td className="py-2.5 px-4 border-r border-[#e8eaed]">
                      <span className="text-[11px] font-medium text-[#888]">匹配结果</span>
                    </td>
                    <td className="py-2.5 px-4 align-top">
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
                              <span className="text-[12px] font-semibold text-[#389e0d]">{sub.materialName}</span>
                              <span className="text-[11px] text-[#8c8c8c] font-mono">{sub.materialCode}</span>
                            </div>
                          ))}
                        </div>
                      ) : candidates && candidates.length === 0 ? (
                        <span className="text-[11px] text-[#ff4d4f]">无匹配选项，请重新选择</span>
                      ) : (
                        <span className="text-[11px] text-[#bbb]">请选择属性值完成配置</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── 步骤4：结构预览 ───────────────────────────────────────────────
function Step4Preview({
  superBOM, projectNo, selections, orderBOMItems
}: {
  superBOM: SuperBOMRecord
  projectNo: string
  selections: Record<string, string[]>
  orderBOMItems: OrderBOMItem[]
}) {
  const [tab, setTab] = useState<"super" | "order">("order")

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border border-[#e8e8e8] rounded-lg p-1 bg-[#f5f5f5] max-w-sm">
        <button
          onClick={() => setTab("super")}
          className={cn("flex-1 py-1.5 text-xs rounded transition-colors", tab === "super" ? "bg-white text-[#1677ff] shadow-sm font-medium" : "text-[#8c8c8c]")}
        >
          超级BOM结构（标记选配）
        </button>
        <button
          onClick={() => setTab("order")}
          className={cn("flex-1 py-1.5 text-xs rounded transition-colors", tab === "order" ? "bg-white text-[#1677ff] shadow-sm font-medium" : "text-[#8c8c8c]")}
        >
          订单BOM结构（生成结果）
        </button>
      </div>

      {tab === "super" && (
        <div className="space-y-1">
          <div className="text-[11px] text-[#8c8c8c] flex gap-4 mb-2">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#1677ff]" />配置类（保留）</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#52c41a]" />选配物料（替换）</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#ff4d4f]" />特征类（未选配，移除）</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#d9d9d9]" />固定件</span>
          </div>
          <div className="border border-[#e8e8e8] rounded-lg overflow-hidden" style={{ maxHeight: "calc(100vh - 380px)", overflowY: "auto" }}>
            <div className="flex items-center gap-2 px-3 py-2 bg-[#e6f4ff] border-b border-[#91caff] text-xs font-medium sticky top-0 z-10">
              <span className="w-2 h-2 rounded-full bg-[#1677ff] shrink-0" />
              <span className="font-mono text-[#0958d9] w-28 shrink-0">{superBOM.parentMaterialCode}</span>
              <span className="flex-1 text-[#0958d9]">{superBOM.parentMaterialName}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#bae0ff] border border-[#91caff] text-[#0958d9]">配置类（保留）</span>
            </div>
            <div className="p-2 space-y-1.5 bg-white">
              {(function renderItems(items: BOMChildItem[], indent: number): React.ReactNode {
                return items.map(item => {
                  const pl = `${8 + indent * 16}px`
                  if (item.materialAttr === "特征类") {
                    const selectedSubIds = selections[item.id] ?? []
                    const chosenSubs = (item.subItems ?? []).filter(s => selectedSubIds.includes(s.id) || selectedSubIds.includes(s.materialCode))
                    if (chosenSubs.length > 0) {
                      return (
                        <div key={item.id} className="rounded-lg border border-[#b7eb8f] overflow-hidden">
                          <div className="flex items-center gap-2 pr-3 py-1 bg-[#fafafa] border-b border-[#f0f0f0] text-xs" style={{ paddingLeft: pl }}>
                            <span className="w-1.5 h-1.5 rounded-full bg-[#d9d9d9] shrink-0" />
                            <span className="font-mono text-[#bfbfbf] w-28 shrink-0 line-through">{item.materialCode}</span>
                            <span className="flex-1 text-[#bfbfbf] line-through">{item.materialName}</span>
                            <span className="text-[10px] text-[#bbb] shrink-0">特征类（已替换，共{chosenSubs.length}条）</span>
                          </div>
                          {chosenSubs.map(chosenSub => (
                            <div key={chosenSub.id} className="flex items-center gap-2 pr-3 py-2 bg-[#f6ffed] text-xs border-t border-[#d9f7be] first:border-t-0" style={{ paddingLeft: `${8 + (indent + 1) * 16}px` }}>
                              <span className="w-2 h-2 rounded-full bg-[#52c41a] shrink-0" />
                              <span className="font-mono text-[#1677ff] font-semibold w-28 shrink-0">{chosenSub.materialCode}</span>
                              <span className="flex-1 text-[#262626] font-medium">{chosenSub.materialName}</span>
                              {chosenSub.specification && <span className="text-[10px] text-[#8c8c8c] shrink-0">{chosenSub.specification}</span>}
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d9f7be] border border-[#b7eb8f] text-[#389e0d] shrink-0">已选配</span>
                              <span className="text-[#8c8c8c] shrink-0 text-[10px]">{chosenSub.quantity}{chosenSub.unit}</span>
                            </div>
                          ))}
                        </div>
                      )
                    }
                    return (
                      <div key={item.id} className="flex items-center gap-2 pr-3 py-1.5 rounded border border-dashed border-[#ffccc7] bg-[#fff1f0] text-xs" style={{ paddingLeft: pl }}>
                        <span className="w-2 h-2 rounded-full bg-[#ff4d4f] shrink-0" />
                        <span className="font-mono text-[#bfbfbf] w-28 shrink-0 line-through">{item.materialCode}</span>
                        <span className="flex-1 text-[#bfbfbf] line-through">{item.materialName}</span>
                        <span className="text-[10px] text-[#ff4d4f] shrink-0">未选配（移除）</span>
                      </div>
                    )
                  }
                  if (item.subItems && item.subItems.length > 0) {
                    return (
                      <div key={item.id}>
                        <div className="flex items-center gap-2 pr-3 py-1.5 rounded bg-[#f0f7ff] text-xs font-medium" style={{ paddingLeft: pl }}>
                          <span className="w-2 h-2 rounded-full bg-[#4096ff] shrink-0" />
                          <span className="font-mono text-[#0958d9] w-28 shrink-0">{item.materialCode}</span>
                          <span className="flex-1 text-[#0958d9]">{item.materialName}</span>
                          <span className="text-[10px] text-[#4096ff] shrink-0">{item.materialAttr}</span>
                        </div>
                        <div className="ml-3 mt-1 space-y-1.5">{renderItems(item.subItems, indent + 1)}</div>
                      </div>
                    )
                  }
                  return (
                    <div key={item.id} className="flex items-center gap-2 pr-3 py-1.5 rounded bg-[#f5f5f5] text-xs" style={{ paddingLeft: pl }}>
                      <span className="w-2 h-2 rounded-full bg-[#d9d9d9] shrink-0" />
                      <span className="font-mono text-[#8c8c8c] w-28 shrink-0">{item.materialCode}</span>
                      <span className="flex-1 text-[#595959]">{item.materialName}</span>
                      <span className="text-[10px] text-[#bbb] shrink-0">固定件</span>
                      <span className="text-[#bbb] shrink-0 text-[10px]">{item.quantity}{item.unit}</span>
                    </div>
                  )
                })
              })(superBOM.bomItems, 0)}
            </div>
          </div>
        </div>
      )}

      {tab === "order" && (
        <div className="border border-[#e8e8e8] rounded-lg overflow-hidden">
          <div className="px-4 py-2 bg-[#f5f7fa] border-b border-[#e8e8e8] flex items-center justify-between">
            <span className="text-xs font-medium text-[#595959]">
              订单BOM结构（顶级节点：{projectNo}）
            </span>
            <span className="text-[11px] text-[#8c8c8c]">
              共 {orderBOMItems.length - 1} 行 &nbsp;·&nbsp;
              选配 {orderBOMItems.filter(i => i.source === "选配").length} &nbsp;·&nbsp;
              固定 {orderBOMItems.filter(i => i.source === "固定" && i.level > 0).length}
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-1 bg-[#fafafa] border-b border-[#f0f0f0] text-[10px] text-[#bbb] font-medium">
            <span className="w-28 shrink-0">物料编码</span>
            <span className="flex-1">名称</span>
            <span className="w-20 text-right shrink-0">规格</span>
            <span className="w-10 text-right shrink-0">数量</span>
            <span className="w-10 shrink-0" />
          </div>
          <div className="divide-y divide-[#f5f5f5]" style={{ maxHeight: "calc(100vh - 400px)", overflowY: "auto" }}>
            {orderBOMItems.map(item => (
              <div
                key={item.id}
                className={cn(
                  "flex items-center gap-2 py-2 text-xs",
                  item.level === 0 ? "bg-[#f5f7fa] px-4" : "px-4",
                  item.source === "选配" && "bg-[#f6ffed]"
                )}
                style={{ paddingLeft: item.level === 0 ? undefined : `${8 + (item.level - 1) * 20}px` }}
              >
                <span className={cn(
                  "shrink-0 rounded-full",
                  item.level === 0 ? "w-2.5 h-2.5 bg-[#1677ff]"
                    : item.level === 1 ? "w-2 h-2 bg-[#4096ff]"
                    : item.source === "选配" ? "w-2 h-2 bg-[#52c41a]"
                    : "w-1.5 h-1.5 bg-[#d9d9d9]"
                )} />
                <span className={cn(
                  "font-mono w-28 shrink-0",
                  item.level === 0 ? "text-[#262626] font-semibold"
                    : item.level === 1 ? "text-[#0958d9] font-semibold"
                    : item.source === "选配" ? "text-[#1677ff] font-semibold"
                    : "text-[#1677ff]"
                )}>{item.materialCode}</span>
                <span className={cn(
                  "flex-1",
                  item.level === 0 ? "text-[#262626] font-medium" : item.level === 1 ? "text-[#262626] font-medium" : "text-[#595959]"
                )}>{item.materialName}</span>
                <span className="text-[#8c8c8c] w-20 text-right shrink-0 text-[10px]">{item.specification}</span>
                <span className="text-[#8c8c8c] w-10 text-right shrink-0">{item.qty}{item.unit}</span>
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded w-10 text-center shrink-0",
                  item.level === 0 ? "invisible"
                    : item.level === 1 ? "bg-[#bae0ff] text-[#0958d9]"
                    : item.source === "选配" ? "bg-[#d9f7be] text-[#389e0d]"
                    : "bg-[#f5f5f5] text-[#8c8c8c]"
                )}>{item.level === 1 ? "配置类" : item.source}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── 步骤5：提交审批 ───────────────────────────────────────────────
function Step5Submit({
  superBOM, projectInfo, orderBOMItems,
}: {
  superBOM: SuperBOMRecord
  projectInfo: ProjectInfo
  orderBOMItems: OrderBOMItem[]
}) {
  return (
    <div className="space-y-5 max-w-2xl">
      <div className="bg-[#f6ffed] border border-[#b7eb8f] rounded-lg p-4 text-xs text-[#237804]">
        <div className="flex items-center gap-2 font-medium mb-1">
          <Check className="w-4 h-4" />
          选配完成，订单BOM结构已生成，请确认后提交审批。
        </div>
        <p className="text-[#52c41a]">工程师审核确认通过后，订单BOM将自动发布，可直接用于生产。</p>
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs">
        {[
          { label: "超级BOM模板", value: superBOM.productName },
          { label: "模板编码", value: superBOM.bomCode },
          { label: "项目号", value: projectInfo.projectNo },
          { label: "订单号", value: projectInfo.orderNo || "（未填写）" },
          { label: "事业部", value: projectInfo.businessUnit },
          { label: "创建人", value: projectInfo.createdBy },
          { label: "BOM节点数", value: `${orderBOMItems.length} 个` },
          { label: "选配件数量", value: `${orderBOMItems.filter(i => i.source === "选配").length} 个` },
        ].map(({ label, value }) => (
          <div key={label} className="bg-[#f5f7fa] rounded px-3 py-2.5">
            <div className="text-[#8c8c8c] mb-0.5">{label}</div>
            <div className="text-[#262626] font-medium text-sm">{value}</div>
          </div>
        ))}
      </div>
      {projectInfo.remark && (
        <div className="bg-[#f5f7fa] rounded px-3 py-2 text-xs">
          <div className="text-[#8c8c8c] mb-0.5">备注</div>
          <div className="text-[#595959]">{projectInfo.remark}</div>
        </div>
      )}
      <div className="bg-[#fffbe6] border border-[#ffe58f] rounded-lg p-3 text-xs text-[#874d00]">
        审批流程说明：提交后订单BOM状态将变为"审批中"，待工程师在系统中确认后自动发布（状态：已发布）。
      </div>
    </div>
  )
}

// ─── 主页面 ────────────────────────────────────────────────────────
interface Props {
  onClose: () => void
}

const DEFAULT_PROJECT_INFO: ProjectInfo = {
  projectNo: "", orderNo: "", businessUnit: "", createdBy: "", remark: "",
}

export function OrderBOMCreatePage({ onClose }: Props) {
  const { addRecord } = useOrderBOMStore()

  const [step, setStep] = useState(1)
  const [selectedSuperBOM, setSelectedSuperBOM] = useState<SuperBOMRecord | null>(null)
  const [projectInfo, setProjectInfo] = useState<ProjectInfo>(DEFAULT_PROJECT_INFO)
  const [projectErrors, setProjectErrors] = useState<Partial<Record<keyof ProjectInfo, string>>>({})

  // attrSelections: featureId -> { attrKey -> selectedValue }
  const [attrSelections, setAttrSelections] = useState<Record<string, Record<string, string>>>({})
  const [constraintErrors, setConstraintErrors] = useState<string[]>([])

  // featureId -> string[]，所有匹配的候选料件都保留
  const featureItems = useMemo(
    () => selectedSuperBOM ? collectFeatureNodes(selectedSuperBOM.bomItems) : [],
    [selectedSuperBOM]
  )
  const legacyCandidatesMap = useMemo(() =>
    Object.fromEntries(
      featureItems.map(feat => {
        const chosen = attrSelections[feat.id] ?? {}
        const keys = collectAttrKeys(feat)
        const allKeysChosen = keys.length > 0 && keys.every(k => (chosen[k] ?? "") !== "")
        return [feat.id, allKeysChosen ? filterCompatibleSubs(feat, chosen) : null]
      })
    ), [featureItems, attrSelections])

  const legacySelections = useMemo(() =>
    Object.fromEntries(
      featureItems
        .filter(f => {
          const c = legacyCandidatesMap[f.id]
          return !!c && c.length >= 1
        })
        .map(f => [f.id, (legacyCandidatesMap[f.id] ?? []).map(s => s.id)])
    ), [featureItems, legacyCandidatesMap])

  const orderBOMItems = useMemo(() => {
    if (!selectedSuperBOM || !projectInfo.projectNo) return []
    return buildOrderBOMItems(selectedSuperBOM, legacySelections, projectInfo.projectNo)
  }, [selectedSuperBOM, legacySelections, projectInfo.projectNo])

  const handleAttrChange = (featId: string, key: string, val: string) => {
    setAttrSelections(prev => {
      const cur = prev[featId] ?? {}
      const already = cur[key] === val
      return { ...prev, [featId]: { ...cur, [key]: already ? "" : val } }
    })
    setConstraintErrors([])
  }

  const handleAttrReset = (featId: string) => {
    setAttrSelections(prev => { const n = { ...prev }; delete n[featId]; return n })
  }

  const handleReset = () => {
    setStep(1)
    setSelectedSuperBOM(null)
    setProjectInfo(DEFAULT_PROJECT_INFO)
    setProjectErrors({})
    setAttrSelections({})
    setConstraintErrors([])
  }

  const handleNext = () => {
    if (step === 1) {
      if (!selectedSuperBOM) return
      setStep(2)
    } else if (step === 2) {
      const errs: typeof projectErrors = {}
      if (!projectInfo.projectNo.trim()) errs.projectNo = "项目号不能为空"
      if (!projectInfo.businessUnit) errs.businessUnit = "请选择事业部"
      if (!projectInfo.createdBy.trim()) errs.createdBy = "创建人不能为空"
      if (Object.keys(errs).length) { setProjectErrors(errs); return }
      setProjectErrors({})
      setStep(3)
    } else if (step === 3) {
      const errors = validateConstraints(
        selectedSuperBOM?.constraints ?? [],
        legacySelections,
        selectedSuperBOM?.bomItems,
      )
      setConstraintErrors(errors)
      if (errors.length) return
      setStep(4)
    } else if (step === 4) {
      setStep(5)
    }
  }

  const handleSubmit = () => {
    if (!selectedSuperBOM) return
    const featureSelectionsArr: FeatureSelection[] = Object.entries(legacySelections).flatMap(([itemId, subIds]) => {
      const item = featureItems.find(i => i.id === itemId)
      return subIds.map(subId => {
        const sub = item?.subItems?.find(s => s.id === subId)
        return {
          featureId: itemId,
          featureName: item?.materialName ?? "",
          featureCode: item?.materialCode ?? "",
          selectedItemId: subId,
          selectedItemCode: sub?.materialCode ?? "",
          selectedItemName: sub?.materialName ?? "",
          selectedItemSpec: sub?.specification,
          qty: sub?.quantity ?? 1,
          unit: sub?.unit ?? "个",
        }
      })
    })

    addRecord({
      superBomId: selectedSuperBOM.id,
      superBomName: selectedSuperBOM.productName,
      projectNo: projectInfo.projectNo,
      orderNo: projectInfo.orderNo,
      categoryId: selectedSuperBOM.categoryId,
      categoryName: selectedSuperBOM.categoryName,
      topMaterialCode: selectedSuperBOM.parentMaterialCode,
      topMaterialName: selectedSuperBOM.parentMaterialName,
      status: "审批中",
      featureSelections: featureSelectionsArr,
      bomItems: orderBOMItems,
      createdBy: projectInfo.createdBy,
      businessUnit: projectInfo.businessUnit,
      remark: projectInfo.remark,
    })

    onClose()
  }

  const canNext = (() => {
    if (step === 1) return !!selectedSuperBOM
    if (step === 3) return constraintErrors.length === 0
    return true
  })()

  const doneCount = featureItems.filter(f => {
    const c = legacyCandidatesMap[f.id]
    return !!c && c.length >= 1
  }).length

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[#f5f7fa]">

      {/* 顶栏 */}
      <div className="flex items-center justify-between px-6 py-3.5 bg-white border-b border-[#e8e8e8] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex items-center gap-1 text-[13px] text-[#595959] hover:text-[#1677ff] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            返回列表
          </button>
          <div className="w-px h-4 bg-[#e5e9ef]" />
          <h2 className="text-sm font-semibold text-[#262626]">新建订单BOM — 选配向导</h2>
          {selectedSuperBOM && (
            <>
              <div className="w-px h-4 bg-[#e5e9ef]" />
              <span className="text-xs text-[#8c8c8c]">{selectedSuperBOM.productName}</span>
              <span className="text-xs font-mono text-[#1677ff]">{selectedSuperBOM.bomCode}</span>
            </>
          )}
        </div>
        {Object.keys(attrSelections).length > 0 && (
          <button
            onClick={handleReset}
            className="flex items-center gap-1 text-[12px] text-[#8c8c8c] hover:text-[#ff4d4f] border border-[#e5e9ef] rounded px-2.5 py-1 hover:border-[#ff4d4f] transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            重置向导
          </button>
        )}
      </div>

      {/* 步骤条 */}
      <div className="flex items-center px-10 py-4 border-b border-[#e8e8e8] shrink-0 bg-white">
        {STEPS.map((s, idx) => {
          const isDone = step > s.key
          const isCurrent = step === s.key
          return (
            <div key={s.key} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1">
                <div className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors",
                  isDone ? "bg-[#52c41a] text-white" : isCurrent ? "bg-[#1677ff] text-white" : "bg-[#e8e8e8] text-[#bbb]"
                )}>
                  {isDone ? <Check className="w-3.5 h-3.5" /> : s.key}
                </div>
                <span className={cn(
                  "text-[11px] whitespace-nowrap",
                  isCurrent ? "text-[#1677ff] font-medium" : isDone ? "text-[#52c41a]" : "text-[#bbb]"
                )}>
                  {s.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div className={cn("flex-1 h-px mx-2 mt-[-14px]", step > s.key ? "bg-[#52c41a]" : "bg-[#e8e8e8]")} />
              )}
            </div>
          )
        })}
      </div>

      {/* 主内容滚动区 */}
      <div className="flex-1 overflow-y-auto px-10 py-6">
        {step === 1 && (
          <Step1SelectSuperBOM selected={selectedSuperBOM} onSelect={setSelectedSuperBOM} />
        )}
        {step === 2 && (
          <Step2ProjectInfo data={projectInfo} onChange={d => setProjectInfo(p => ({ ...p, ...d }))} errors={projectErrors} />
        )}
        {step === 3 && selectedSuperBOM && (
          <Step3FeatureSelection
            superBOM={selectedSuperBOM}
            attrSelections={attrSelections}
            onAttrChange={handleAttrChange}
            onAttrReset={handleAttrReset}
            constraintErrors={constraintErrors}
          />
        )}
        {step === 4 && selectedSuperBOM && (
          <Step4Preview
            superBOM={selectedSuperBOM}
            selections={legacySelections}
            orderBOMItems={orderBOMItems}
            projectNo={projectInfo.projectNo}
          />
        )}
        {step === 5 && selectedSuperBOM && (
          <Step5Submit
            superBOM={selectedSuperBOM}
            projectInfo={projectInfo}
            orderBOMItems={orderBOMItems}
          />
        )}
      </div>

      {/* 底部操作栏 */}
      <div className="flex items-center justify-between px-10 py-4 border-t border-[#e8e8e8] bg-white shrink-0">
        <div className="text-xs text-[#8c8c8c]">
          {step === 1 && selectedSuperBOM && (
            <span>已选：<span className="text-[#1677ff]">{selectedSuperBOM.productName}</span></span>
          )}
          {step === 3 && selectedSuperBOM && (
            <span>
              已选配 <span className={cn("font-semibold", doneCount === featureItems.length ? "text-[#52c41a]" : "text-[#1677ff]")}>{doneCount}</span> / {featureItems.length} 个特征项
              {doneCount < featureItems.length && <span className="ml-1 text-[#8c8c8c]">（未选配项将在订单BOM中移除）</span>}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {step > 1 && (
            <Button variant="outline" size="sm" className="h-9 px-5 text-xs" onClick={() => setStep(s => s - 1)}>
              <ChevronLeft className="w-3.5 h-3.5 mr-1" />
              上一步
            </Button>
          )}
          <Button variant="outline" size="sm" className="h-9 px-5 text-xs" onClick={onClose}>
            取消
          </Button>
          {step < 5 ? (
            <Button
              size="sm"
              className="h-9 px-6 text-xs bg-[#1677ff] hover:bg-[#0958d9] disabled:opacity-40"
              disabled={!canNext}
              onClick={handleNext}
            >
              下一步 <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          ) : (
            <Button
              size="sm"
              className="h-9 px-6 text-xs bg-[#52c41a] hover:bg-[#389e0d]"
              onClick={handleSubmit}
            >
              提交审批
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
