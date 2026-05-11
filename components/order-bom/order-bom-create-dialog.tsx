"use client"

import { useState, useMemo } from "react"
import { X, Check, ChevronRight, ChevronLeft, ChevronDown, AlertCircle, Info, Package } from "lucide-react"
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
  selections: Record<string, string>,   // featureItemId -> selectedSubItemId
  bomItems?: BOMChildItem[],            // 超级BOM的所有子项，用于必选校验
): string[] {
  const errors: string[] = []
  const selectedFeatureIds = new Set(Object.keys(selections))
  // selections value 是 BOMChildItem.id，映射到 materialCode 以匹配约束数据
  const selectedSubItemIds = new Set(Object.values(selections))
  const selectedSubCodes = new Set(
    (bomItems ? bomItems.flatMap(i => i.subItems ?? []) : [])
      .filter(s => selectedSubItemIds.has(s.id))
      .map(s => s.materialCode)
  )
  const isSubSelected = (codeOrId: string) =>
    selectedSubCodes.has(codeOrId) || selectedSubItemIds.has(codeOrId)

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
      // 必选约束：先尝试用 featureItemId 直接匹配 selections key（精确匹配）
      // 若约束的 featureItemId 与 BOMItem.id 不一致，则退回到
      // 检查「该特征类下是否有任意子项被选中」
      const directMatch = selectedFeatureIds.has(c.featureItemId)

      // 从 bomItems 找到与 featureItemName 或 featureItemId 对应的特征类节点
      const featureItem = bomItems?.find(
        b => b.id === c.featureItemId ||
          b.materialName === c.featureItemName ||
          b.materialCode === c.featureItemId
      )
      const indirectMatch = featureItem
        ? selectedFeatureIds.has(featureItem.id)
        : false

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
  selections: Record<string, string>,  // featureItemId -> selectedSubItemId
  projectNo: string
): OrderBOMItem[] {
  const result: OrderBOMItem[] = []
  const topId = "top"
  const configId = "config"

  // 顶级节点：项目号
  result.push({
    id: topId,
    parentId: null,
    level: 0,
    materialCode: projectNo,
    materialName: `订单BOM（${projectNo}）`,
    qty: 1,
    unit: "台",
    materialAttr: "配置类",
    source: "固定",
  })

  // 配置类节点：来自 superBOM.parentMaterialCode，挂在顶级节点下
  result.push({
    id: configId,
    parentId: topId,
    level: 1,
    materialCode: superBOM.parentMaterialCode,
    materialName: superBOM.parentMaterialName,
    qty: 1,
    unit: "台",
    materialAttr: superBOM.parentMaterialAttr,
    source: "固定",
  })

  // 递归处理 BOM 子项：
  // - materialAttr === "特征类"：用选配物料替换，未选配则移除
  // - 其他有子项的节点（置留类/配置类）：保留节点本身，递归处理其子项
  // - 叶子节点（固定件）：直接保留
  function processItems(items: BOMChildItem[], parentId: string, level: number) {
    items.forEach(item => {
      if (item.materialAttr === "特征类") {
        // 特征类节点：找到选配子项后插入，未选配则跳过（移除）
        const selectedSubId = selections[item.id]
        const sub = item.subItems?.find(
          s => s.id === selectedSubId || s.materialCode === selectedSubId
        )
        if (sub) {
          result.push({
            id: `sel-${sub.id}`,
            parentId,
            level,
            materialCode: sub.materialCode,
            materialName: sub.materialName,
            specification: sub.specification,
            qty: sub.quantity,
            unit: sub.unit,
            materialAttr: sub.materialAttr,
            source: "选配",
          })
        }
        // 未选配：不插入，直接移除
      } else if (item.subItems && item.subItems.length > 0) {
        // 非特征类但有子项（如置留类/内部配置类）：保留节点，递归处理子项
        const nodeId = `node-${item.id}`
        result.push({
          id: nodeId,
          parentId,
          level,
          materialCode: item.materialCode,
          materialName: item.materialName,
          specification: item.specification,
          qty: item.quantity,
          unit: item.unit,
          materialAttr: item.materialAttr,
          source: "固定",
        })
        processItems(item.subItems, nodeId, level + 1)
      } else {
        // 叶子固定件：直接保留
        result.push({
          id: `fixed-${item.id}`,
          parentId,
          level,
          materialCode: item.materialCode,
          materialName: item.materialName,
          specification: item.specification,
          qty: item.quantity,
          unit: item.unit,
          materialAttr: item.materialAttr,
          source: "固定",
        })
      }
    })
  }

  processItems(superBOM.bomItems, configId, 2)

  return result
}

// ─── 步骤1：选择超级BOM ────────────────────────────────────────────
function Step1SelectSuperBOM({
  onSelect,
  selected,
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
        <span>请选择一个已发布的超级BOM模板���为选配基础，选配完成后系统将自动生成订单BOM结构。</span>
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

      <div className="border border-[#e8e8e8] rounded-lg overflow-hidden max-h-72 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#bbb]">暂无已发布的超级BOM</div>
        ) : filtered.map(r => {
          const isSelected = selected?.id === r.id
          return (
            <div
              key={r.id}
              onClick={() => onSelect(r)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 border-b border-[#f0f0f0] last:border-0 cursor-pointer transition-colors",
                isSelected ? "bg-[#e6f4ff] border-l-2 border-l-[#1677ff]" : "hover:bg-[#f5f7fa]"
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
                  <span className="text-xs font-medium text-[#262626] truncate">{r.productName}</span>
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
    <div className="space-y-5">
      <div className="bg-[#fffbe6] border border-[#ffe58f] rounded-lg p-3 flex gap-2 text-xs text-[#874d00]">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>项目号为必填项，将作为订单BOM顶级节点编码；订单号选填，用于关联销售订单。</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-[#555] mb-1.5">
            项目号 <span className="text-red-500">*</span>
          </label>
          <input
            value={data.projectNo}
            onChange={e => onChange({ projectNo: e.target.value })}
            placeholder="如：PRJ-2026-001"
            className={cn(
              "w-full h-8 px-3 text-xs border rounded outline-none focus:border-[#1677ff] transition-colors",
              errors.projectNo ? "border-red-400" : "border-[#d9d9d9]"
            )}
          />
          {errors.projectNo && <p className="text-[11px] text-red-500 mt-0.5">{errors.projectNo}</p>}
        </div>
        <div>
          <label className="block text-xs text-[#555] mb-1.5">订单号</label>
          <input
            value={data.orderNo}
            onChange={e => onChange({ orderNo: e.target.value })}
            placeholder="如：SO-2026-10001"
            className="w-full h-8 px-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs text-[#555] mb-1.5">
            事业部 <span className="text-red-500">*</span>
          </label>
          <select
            value={data.businessUnit}
            onChange={e => onChange({ businessUnit: e.target.value })}
            className={cn(
              "w-full h-8 px-3 text-xs border rounded outline-none focus:border-[#1677ff] bg-white",
              errors.businessUnit ? "border-red-400" : "border-[#d9d9d9]"
            )}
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
          <label className="block text-xs text-[#555] mb-1.5">
            创建人 <span className="text-red-500">*</span>
          </label>
          <input
            value={data.createdBy}
            onChange={e => onChange({ createdBy: e.target.value })}
            placeholder="请输入创建人姓名"
            className={cn(
              "w-full h-8 px-3 text-xs border rounded outline-none focus:border-[#1677ff] transition-colors",
              errors.createdBy ? "border-red-400" : "border-[#d9d9d9]"
            )}
          />
          {errors.createdBy && <p className="text-[11px] text-red-500 mt-0.5">{errors.createdBy}</p>}
        </div>
        <div className="col-span-2">
          <label className="block text-xs text-[#555] mb-1.5">备注</label>
          <textarea
            value={data.remark}
            onChange={e => onChange({ remark: e.target.value })}
            rows={2}
            placeholder="选填，客户要求或特殊说��..."
            className="w-full px-3 py-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] resize-none transition-colors"
          />
        </div>
      </div>
    </div>
  )
}

// ─── 约束可见性计算 ───────────────────────────────────────────────
type ConstraintHint = {
  kind: "互斥" | "依赖" | "必选"
  label: string   // 行内徽章文字
  detail: string  // 悬停详情
}
type SubItemState = {
  blocked: boolean          // 被当前选择互斥，不可选
  required: boolean         // 被当前选择依赖，需要选
  blockReason: string       // 互斥原因描述
  requireReason: string     // 依赖原因描述
  hints: ConstraintHint[]   // 所有行�����提示（含互斥/依赖/必选）
}

function computeSubItemStates(
  constraints: ConfigConstraint[],
  selections: Record<string, string>,   // featureItemId -> selectedSubItemId (BOMChildItem.id)
  allItems: BOMChildItem[]
): Record<string, SubItemState> {
  const result: Record<string, SubItemState> = {}

  // 结果统一以 materialCode 为 key，与约束数据一致
  const init = (code: string) => {
    if (!result[code]) result[code] = { blocked: false, required: false, blockReason: "", requireReason: "", hints: [] }
  }

  // 将已选的 BOMChildItem.id 映射为 materialCode
  const selectedSubItemIds = new Set(Object.values(selections))
  const selectedSubCodes = new Set(
    allItems.filter(i => selectedSubItemIds.has(i.id)).map(i => i.materialCode)
  )
  // 统一判断：约束中存的是 materialCode，因此只�� materialCode 集合匹配
  const isSelected = (codeOrId: string) =>
    selectedSubCodes.has(codeOrId) || selectedSubItemIds.has(codeOrId)

  for (const c of constraints) {
    if (!c.isActive) continue

    if (c.type === "互斥") {
      if (isSelected(c.sourceItemId)) {
        init(c.targetItemId)
        result[c.targetItemId].blocked = true
        result[c.targetItemId].blockReason = `与已选「${c.sourceItemName}」互斥，不可同时选配`
        result[c.targetItemId].hints.push({ kind: "互斥", label: "互斥", detail: `与已选「${c.sourceItemName}」互斥` })
        init(c.sourceItemId)
        result[c.sourceItemId].hints.push({ kind: "互斥", label: "互斥已生效", detail: `已锁定「${c.targetItemName}」，两者互斥` })
      }
      if (isSelected(c.targetItemId)) {
        init(c.sourceItemId)
        result[c.sourceItemId].blocked = true
        result[c.sourceItemId].blockReason = `与已选「${c.targetItemName}」互斥，不可同时选配`
        result[c.sourceItemId].hints.push({ kind: "互斥", label: "互斥", detail: `与已选「${c.targetItemName}」互斥` })
        init(c.targetItemId)
        result[c.targetItemId].hints.push({ kind: "互斥", label: "互斥已生效", detail: `已锁定「${c.sourceItemName}」，两者互斥` })
      }
    }

    if (c.type === "依赖") {
      if (isSelected(c.sourceItemId)) {
        init(c.targetItemId)
        result[c.targetItemId].required = true
        result[c.targetItemId].requireReason = `「${c.sourceItemName}」依赖此项，请同时选配`
        result[c.targetItemId].hints.push({ kind: "依赖", label: "依赖需选", detail: `「${c.sourceItemName}」依赖此项，请同时选配` })
        init(c.sourceItemId)
        const targetSel = isSelected(c.targetItemId)
        result[c.sourceItemId].hints.push({
          kind: "依赖",
          label: targetSel ? "依赖已满足" : "依赖未满足",
          detail: targetSel ? `已同时选配「${c.targetItemName}」` : `需同时选配「${c.targetItemName}」`,
        })
      }
    }

    if (c.type === "必选") {
      // 找到对应的特征项节点下的所有子项，若该特征项尚未选配则提示"必选"
      const featureNode = allItems.find(
        i => i.id === c.featureItemId || i.materialName === c.featureItemName
      )
      const featureSelected = featureNode ? !!selections[featureNode.id] : false
      if (!featureSelected && featureNode?.subItems) {
        for (const sub of featureNode.subItems) {
          init(sub.id)
          result[sub.id].hints.push({
            kind: "必选",
            label: "必选",
            detail: `「${c.featureItemName}」为必选配置项，必须选配`,
          })
        }
      }
    }
  }

  return result
}

// ─── 属性约束求值引擎 ──────────────────────────────────────────────
// 支持新格式（conditions[] + conditionLogic AND/OR + targets[]）
// 同时向后兼容旧格式（condFeatureId / tgtFeatureId 单条件字段）
// 返回 map: featureId -> Set<subItemId>（被 blocked 的子项）
function computeAttrConstraintBlocks(
  attributeConstraints: AttributeConstraint[],
  selections: Record<string, string>,   // featureItemId -> selectedSubItemId
  allItems: BOMChildItem[]
): Record<string, Set<string>> {
  const blocked: Record<string, Set<string>> = {}

  // 判断子项是否含某属性 key=value
  const itemHasAttr = (sub: BOMChildItem, key: string, value: string) =>
    (sub.attributes ?? []).some(a => a.key === key && a.value === value)

  // 递归展平
  function flattenAll(items: BOMChildItem[]): BOMChildItem[] {
    return items.flatMap(i => [i, ...(i.subItems ? flattenAll(i.subItems) : [])])
  }

  // 取某特征类节点的直接子项（选配物料）
  const getFeatureSubItems = (featureId: string): BOMChildItem[] => {
    const flat = flattenAll(allItems)
    return flat.find(i => i.id === featureId)?.subItems ?? []
  }

  // 判断单个条件是否成立（featureId 下已选子项 attrKey=attrValue）
  const conditionMet = (featureId: string, attrKey: string, attrValue: string): boolean => {
    if (!featureId || !attrKey || !attrValue) return false
    const selectedId = selections[featureId]
    if (!selectedId) return false
    const sub = getFeatureSubItems(featureId).find(s => s.id === selectedId)
    if (!sub) return false
    return itemHasAttr(sub, attrKey, attrValue)
  }

  // 对目标特征类应用 allow/block 效果
  const applyEffect = (tgtFeatureId: string, tgtAttrKey: string, tgtAttrValue: string, effect: string) => {
    if (!tgtFeatureId || !tgtAttrKey || !tgtAttrValue) return
    const tgtSubs = getFeatureSubItems(tgtFeatureId)
    if (!blocked[tgtFeatureId]) blocked[tgtFeatureId] = new Set()
    if (effect === "仅允许") {
      for (const sub of tgtSubs) {
        if (!itemHasAttr(sub, tgtAttrKey, tgtAttrValue)) {
          blocked[tgtFeatureId].add(sub.id)
        }
      }
    } else if (effect === "禁止") {
      for (const sub of tgtSubs) {
        if (itemHasAttr(sub, tgtAttrKey, tgtAttrValue)) {
          blocked[tgtFeatureId].add(sub.id)
        }
      }
    }
  }

  for (const ac of attributeConstraints) {
    if (!ac.isActive) continue

    // ── 新格式：conditions[] + conditionLogic + targets[] ──
    if (ac.conditions && ac.conditions.length > 0) {
      const logic = ac.conditionLogic ?? "AND"
      const results = ac.conditions.map(c => conditionMet(c.featureId, c.attrKey, c.attrValue))
      const triggered = logic === "AND"
        ? results.every(Boolean)       // 所有条件同时成立
        : results.some(Boolean)        // 任一条件成立
      if (!triggered) continue

      const targets = ac.targets && ac.targets.length > 0
        ? ac.targets
        // 兼容：若 targets 为空但有旧字段，降级为旧目标
        : ac.tgtFeatureId ? [{ id: "", featureId: ac.tgtFeatureId, featureCode: ac.tgtFeatureCode ?? "", attrKey: ac.tgtAttrKey ?? "", attrValue: ac.tgtAttrValue ?? "" }] : []

      for (const tgt of targets) {
        applyEffect(tgt.featureId, tgt.attrKey, tgt.attrValue, ac.effect)
      }
      continue
    }

    // ── 旧格式兼容（单条件单目标）──
    if (!ac.condFeatureId || !ac.condAttrKey || !ac.condAttrValue) continue
    if (!ac.tgtFeatureId || !ac.tgtAttrKey || !ac.tgtAttrValue) continue
    if (!conditionMet(ac.condFeatureId, ac.condAttrKey, ac.condAttrValue)) continue
    applyEffect(ac.tgtFeatureId, ac.tgtAttrKey, ac.tgtAttrValue, ac.effect)
  }

  return blocked
}

// ─── 步骤3：特征项选配（矩阵型） ──────────────────────────────────
function Step3FeatureSelection({
  superBOM,
  selections,
  onChange,
  constraintErrors,
}: {
  superBOM: SuperBOMRecord
  selections: Record<string, string>
  onChange: (itemId: string, subItemId: string) => void
  constraintErrors: string[]
}) {
  const [fixedExpanded, setFixedExpanded] = useState(false)
  const [constraintPanelOpen, setConstraintPanelOpen] = useState(false)

  // 递归展平，收集所有节点
  function flattenItems(items: BOMChildItem[]): BOMChildItem[] {
    return items.flatMap(i => [i, ...(i.subItems ? flattenItems(i.subItems) : [])])
  }
  const allFlatItems = flattenItems(superBOM.bomItems)

  // 特征项：materialAttr === "特征类" 且有子选项可供选配
  const featureItems = allFlatItems.filter(
    i => i.materialAttr === "特征类" && i.subItems && i.subItems.length > 0
  )
  // 固定件：configAttr === "固定"，无需选配
  const fixedItems = allFlatItems.filter(
    i => i.configAttr === "固定" && (!i.subItems || i.subItems.length === 0)
  )
  const selectedCount = featureItems.filter(i => !!selections[i.id]).length

  // 实时计算每个子项的旧式约束状态（物料编码级）
  const subItemStates = computeSubItemStates(superBOM.constraints, selections, allFlatItems)
  // 实时计算属性约束阻断状态（featureId -> blocked subItemIds）
  const attrBlocked = computeAttrConstraintBlocks(
    superBOM.attributeConstraints ?? [],
    selections,
    superBOM.bomItems
  )
  const activeAttrConstraints = (superBOM.attributeConstraints ?? []).filter(ac => ac.isActive)

  return (
    <div className="space-y-3">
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
      <div className="text-xs text-[#595959] flex items-center gap-1">
        共 <span className="font-medium text-[#262626]">{featureItems.length}</span> 个特征项，
        <span className="font-medium text-[#262626]">{fixedItems.length}</span> 个固定件
        <span className="mx-1 text-[#d9d9d9]">|</span>
        <span className="font-semibold text-[#52c41a]">{selectedCount} / {featureItems.length}</span>
        <span>已选配</span>
        {(superBOM.constraints.filter(c => c.isActive).length > 0 || activeAttrConstraints.length > 0) && (
          <button
            type="button"
            onClick={() => setConstraintPanelOpen(v => !v)}
            className="ml-2 flex items-center gap-1 text-[#8c8c8c] hover:text-[#1677ff] transition-colors"
          >
            <Info className="w-3 h-3" />
            <span>
              含 {activeAttrConstraints.length} 条属性约束规则，选配时实时生效
            </span>
            <ChevronDown className={cn("w-3 h-3 transition-transform", constraintPanelOpen && "rotate-180")} />
          </button>
        )}
      </div>

      {/* 属性约束规则展开面板 */}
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
                  ac.effect === "仅允许"
                    ? "bg-[#f6ffed] border-[#b7eb8f] text-[#389e0d]"
                    : "bg-[#fff1f0] border-[#ffccc7] text-[#cf1322]"
                )}>
                  {ac.effect}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[#262626]">
                    <span className="text-[#8c8c8c]">当</span>
                    <span className="text-[#1677ff] font-mono mx-1">{ac.condFeatureCode}</span>
                    <span className="text-[#8c8c8c]">中选了</span>
                    <span className="mx-1 px-1 bg-[#f0f7ff] rounded text-[#1677ff]">{ac.condAttrKey}={ac.condAttrValue}</span>
                    <span className="text-[#8c8c8c]">的物料，则</span>
                    <span className="text-[#1677ff] font-mono mx-1">{ac.tgtFeatureCode}</span>
                    <span className={cn("mx-0.5 font-medium", ac.effect === "仅允许" ? "text-[#389e0d]" : "text-[#cf1322]")}>{ac.effect}</span>
                    <span className="mx-1 px-1 bg-[#f0f7ff] rounded text-[#1677ff]">{ac.tgtAttrKey}={ac.tgtAttrValue}</span>
                    <span className="text-[#8c8c8c]">的物料</span>
                  </div>
                  {ac.description && (
                    <p className="mt-0.5 text-[#8c8c8c]">{ac.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 全展开选配区：固定高度滚动容器，所有特征组同时可见 */}
      <div className="overflow-y-auto space-y-2 pr-0.5" style={{ maxHeight: 420 }}>
        {featureItems.map(item => {
          const selectedId = selections[item.id] || ""
          const isGroupDone = !!selectedId
          const hintStyle: Record<ConstraintHint["kind"], string> = {
            "互斥": "bg-[#fff1f0] border-[#ffccc7] text-[#cf1322]",
            "依赖": "bg-[#e6f4ff] border-[#91caff] text-[#0958d9]",
            "必选": "bg-[#fff7e6] border-[#ffd591] text-[#d46b08]",
          }
          return (
            <div
              key={item.id}
              className={cn(
                "border rounded-xl overflow-hidden",
                isGroupDone ? "border-[#b7eb8f]" : "border-[#e8e8e8]"
              )}
            >
              {/* 特征组标题行 */}
              <div className={cn(
                "flex items-center justify-between px-4 py-2.5 border-b",
                isGroupDone ? "bg-[#f6ffed] border-[#b7eb8f]" : "bg-[#fafafa] border-[#f0f0f0]"
              )}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={cn(
                    "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                    isGroupDone ? "border-[#52c41a] bg-[#52c41a]" : "border-[#d9d9d9] bg-white"
                  )}>
                    {isGroupDone && <Check className="w-2.5 h-2.5 text-white" />}
                  </span>
                  <span className="text-sm font-semibold text-[#262626]">{item.materialName}</span>
                  <span className="text-xs font-mono text-[#8c8c8c] shrink-0">{item.materialCode}</span>
                  {item.remark && (
                    <span className="text-xs text-[#8c8c8c] truncate hidden sm:block">
                      {item.remark.startsWith("多选一") ? item.remark : `多选一：${item.remark}`}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isGroupDone && (
                    <button
                      type="button"
                      onClick={() => onChange(item.id, "")}
                      className="text-[11px] px-2 py-0.5 rounded border bg-white border-[#d9d9d9] text-[#8c8c8c] hover:border-[#ff4d4f] hover:text-[#ff4d4f] transition-colors"
                    >
                      取消选配
                    </button>
                  )}
                  <span className={cn(
                    "text-[11px] px-2 py-0.5 rounded border",
                    item.configAttr === "可选择"
                      ? "bg-[#fff7e6] text-[#d46b08] border-[#ffd591]"
                      : item.configAttr === "可替换"
                      ? "bg-[#fff7e6] text-[#d46b08] border-[#ffd591]"
                      : item.configAttr === "可修改"
                      ? "bg-[#e6f4ff] text-[#0958d9] border-[#91caff]"
                      : "bg-[#f5f5f5] text-[#666] border-[#d9d9d9]"
                  )}>
                    {item.configAttr || "多选一"}
                  </span>
                </div>
              </div>

              {/* 列表列头 */}
              <div className="flex items-center gap-3 px-4 py-1 bg-[#fafafa] border-b border-[#f5f5f5] text-[10px] text-[#bbb] font-medium">
                <span className="w-4 shrink-0" />
                <span className="w-28 shrink-0">物料编码</span>
                <span className="flex-1">名称</span>
                <span className="w-20 text-right shrink-0">规格</span>
                <span className="w-8 text-right shrink-0">数量</span>
                <span className="w-16 shrink-0" />
              </div>

              {/* 子项行 */}
              <div className="divide-y divide-[#f5f5f5] bg-white">
                {item.subItems?.map(sub => {
                  const isSel = selectedId === sub.id
                  const state = subItemStates[sub.materialCode] ?? subItemStates[sub.id]
                  // 属性约束阻断：检查此特征类下该子项是否在 attrBlocked 集合中
                  const isAttrBlocked = !!(attrBlocked[item.id]?.has(sub.id))
                  // 哪条属性约束导致了阻断（用于提示）
                  const blockingAC = isAttrBlocked
                    ? activeAttrConstraints.find(ac =>
                        ac.tgtFeatureId === item.id &&
                        (ac.effect === "仅允许"
                          ? !(sub.attributes ?? []).some(a => a.key === ac.tgtAttrKey && a.value === ac.tgtAttrValue)
                          : (sub.attributes ?? []).some(a => a.key === ac.tgtAttrKey && a.value === ac.tgtAttrValue)
                        )
                      )
                    : undefined
                  const isBlocked = !!state?.blocked || isAttrBlocked
                  const blockReason = state?.blockReason ||
                    (isAttrBlocked && blockingAC
                      ? `属性约束「${blockingAC.name || blockingAC.condAttrKey + "=" + blockingAC.condAttrValue}」：${blockingAC.effect}${blockingAC.tgtAttrKey}=${blockingAC.tgtAttrValue}的物料`
                      : "")
                  const isRequired = !!state?.required && !isSel
                  const hints = state?.hints ?? []

                  return (
                    <label
                      key={sub.id}
                      title={isBlocked ? (blockReason || state?.blockReason) : isRequired ? state?.requireReason : undefined}
                      className={cn(
                        "flex items-center gap-3 px-4 py-2.5 transition-colors",
                        isBlocked
                          ? "bg-[#fafafa] cursor-not-allowed opacity-50"
                          : isSel
                          ? "bg-[#f6ffed] cursor-pointer"
                          : isRequired
                          ? "bg-[#fffbe6] cursor-pointer hover:bg-[#fff7cc]"
                          : "bg-white cursor-pointer hover:bg-[#f5f7fa]"
                      )}
                    >
                      <span className={cn(
                        "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0",
                        isBlocked ? "border-[#d9d9d9] bg-[#f0f0f0]"
                          : isSel ? "border-[#52c41a]"
                          : isRequired ? "border-[#faad14]"
                          : "border-[#d9d9d9]"
                      )}>
                        {isSel && <span className="w-2 h-2 rounded-full bg-[#52c41a]" />}
                      </span>
                      <input
                        type="radio"
                        name={`feat-${item.id}`}
                        value={sub.id}
                        checked={isSel}
                        disabled={isBlocked}
                        onChange={() => { if (!isBlocked) onChange(item.id, isSel ? "" : sub.id) }}
                        className="sr-only"
                      />
                      <span className={cn(
                        "text-xs font-mono w-28 shrink-0",
                        isBlocked ? "text-[#bfbfbf]" : isSel ? "text-[#1677ff] font-semibold" : "text-[#1677ff]"
                      )}>{sub.materialCode}</span>
                      <span className={cn(
                        "text-xs flex-1",
                        isBlocked ? "text-[#bfbfbf] line-through" : isSel ? "text-[#262626] font-medium" : "text-[#595959]"
                      )}>{sub.materialName}</span>
                      <span className={cn(
                        "text-xs w-20 text-right shrink-0",
                        isBlocked ? "text-[#d9d9d9]" : "text-[#8c8c8c]"
                      )}>{sub.specification}</span>
                      <span className={cn(
                        "text-xs w-8 text-right shrink-0",
                        isBlocked ? "text-[#d9d9d9]" : "text-[#8c8c8c]"
                      )}>{sub.quantity}{sub.unit}</span>
                      {hints.length > 0 ? (
                        <span className="flex items-center gap-1 w-16 shrink-0 justify-end">
                          {hints.map((h, hi) => (
                            <span key={hi} title={h.detail} className={cn(
                              "text-[10px] px-1.5 py-0.5 rounded border font-medium leading-none",
                              hintStyle[h.kind]
                            )}>{h.label}</span>
                          ))}
                        </span>
                      ) : <span className="w-16 shrink-0" />}
                    </label>
                  )
                })}
              </div>
            </div>
          )
        })}

        {/* 固定件折叠区 */}
        {fixedItems.length > 0 && (
          <div>
            <button
              type="button"
              onClick={() => setFixedExpanded(v => !v)}
              className="flex items-center gap-1.5 text-xs text-[#8c8c8c] hover:text-[#595959] transition-colors select-none py-1"
            >
              <ChevronRight className={cn("w-3.5 h-3.5 transition-transform", fixedExpanded && "rotate-90")} />
              固���件（{fixedItems.length} 项，无需选配）
            </button>
            {fixedExpanded && (
              <div className="mt-1 border border-[#e8e8e8] rounded-lg overflow-hidden divide-y divide-[#f0f0f0]">
                {fixedItems.map(item => (
                  <div key={item.id} className="flex items-center gap-3 px-4 py-2.5 bg-[#fafafa] text-xs">
                    <span className="w-2 h-2 rounded-full bg-[#d9d9d9] shrink-0" />
                    <span className="font-mono text-[#bfbfbf] w-28 shrink-0">{item.materialCode}</span>
                    <span className="text-[#8c8c8c] flex-1">{item.materialName}</span>
                    {item.specification && <span className="text-[#bfbfbf] shrink-0">{item.specification}</span>}
                    <span className="text-[#bfbfbf] shrink-0">{item.quantity}{item.unit}</span>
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

// ─── 步骤4：结构预览 ───────────────────────────────────────────────
function Step4Preview({
  superBOM, projectNo, selections, orderBOMItems
}: {
  superBOM: SuperBOMRecord
  projectNo: string
  selections: Record<string, string>
  orderBOMItems: OrderBOMItem[]
}) {
  const [tab, setTab] = useState<"super" | "order">("order")

  return (
    <div className="space-y-3">
      <div className="flex gap-1 border border-[#e8e8e8] rounded-lg p-1 bg-[#f5f5f5]">
        <button
          onClick={() => setTab("super")}
          className={cn(
            "flex-1 py-1.5 text-xs rounded transition-colors",
            tab === "super" ? "bg-white text-[#1677ff] shadow-sm font-medium" : "text-[#8c8c8c]"
          )}
        >
          超级BOM结构（标记选配）
        </button>
        <button
          onClick={() => setTab("order")}
          className={cn(
            "flex-1 py-1.5 text-xs rounded transition-colors",
            tab === "order" ? "bg-white text-[#1677ff] shadow-sm font-medium" : "text-[#8c8c8c]"
          )}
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
          <div className="border border-[#e8e8e8] rounded-lg overflow-hidden max-h-64 overflow-y-auto">
            {/* 配置类节点 */}
            <div className="flex items-center gap-2 px-3 py-2 bg-[#e6f4ff] border-b border-[#91caff] text-xs font-medium sticky top-0 z-10">
              <span className="w-2 h-2 rounded-full bg-[#1677ff] shrink-0" />
              <span className="font-mono text-[#0958d9] w-28 shrink-0">{superBOM.parentMaterialCode}</span>
              <span className="flex-1 text-[#0958d9]">{superBOM.parentMaterialName}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#bae0ff] border border-[#91caff] text-[#0958d9]">配置类（保留）</span>
            </div>

            {/* 子项：递归渲染，特征类→选配替换 / 其他节点保留 / 固定件保留 */}
            <div className="p-2 space-y-1.5 bg-white">
              {(function renderItems(items: BOMChildItem[], indent: number): React.ReactNode {
                return items.map(item => {
                  const pl = `${8 + indent * 16}px`

                  if (item.materialAttr === "特征类") {
                    const selectedSubId = selections[item.id]
                    const chosenSub = item.subItems?.find(
                      s => s.id === selectedSubId || s.materialCode === selectedSubId
                    )
                    if (chosenSub) {
                      return (
                        <div key={item.id} className="rounded-lg border border-[#b7eb8f] overflow-hidden">
                          <div className="flex items-center gap-2 pr-3 py-1 bg-[#fafafa] border-b border-[#f0f0f0] text-xs" style={{ paddingLeft: pl }}>
                            <span className="w-1.5 h-1.5 rounded-full bg-[#d9d9d9] shrink-0" />
                            <span className="font-mono text-[#bfbfbf] w-28 shrink-0 line-through">{item.materialCode}</span>
                            <span className="flex-1 text-[#bfbfbf] line-through">{item.materialName}</span>
                            <span className="text-[10px] text-[#bbb] shrink-0">特征类（已替换）</span>
                          </div>
                          <div className="flex items-center gap-2 pr-3 py-2 bg-[#f6ffed] text-xs" style={{ paddingLeft: `${8 + (indent + 1) * 16}px` }}>
                            <span className="w-2 h-2 rounded-full bg-[#52c41a] shrink-0" />
                            <span className="font-mono text-[#1677ff] font-semibold w-28 shrink-0">{chosenSub.materialCode}</span>
                            <span className="flex-1 text-[#262626] font-medium">{chosenSub.materialName}</span>
                            {chosenSub.specification && <span className="text-[10px] text-[#8c8c8c] shrink-0">{chosenSub.specification}</span>}
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#d9f7be] border border-[#b7eb8f] text-[#389e0d] shrink-0">已选配</span>
                            <span className="text-[#8c8c8c] shrink-0 text-[10px]">{chosenSub.quantity}{chosenSub.unit}</span>
                          </div>
                        </div>
                      )
                    }
                    // 未选配：移除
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
                    // 非特征类有子项（置留类等）：保留并递归
                    return (
                      <div key={item.id}>
                        <div className="flex items-center gap-2 pr-3 py-1.5 rounded bg-[#f0f7ff] text-xs font-medium" style={{ paddingLeft: pl }}>
                          <span className="w-2 h-2 rounded-full bg-[#4096ff] shrink-0" />
                          <span className="font-mono text-[#0958d9] w-28 shrink-0">{item.materialCode}</span>
                          <span className="flex-1 text-[#0958d9]">{item.materialName}</span>
                          <span className="text-[10px] text-[#4096ff] shrink-0">{item.materialAttr}</span>
                        </div>
                        <div className="ml-3 mt-1 space-y-1.5">
                          {renderItems(item.subItems, indent + 1)}
                        </div>
                      </div>
                    )
                  }

                  // 叶子固定件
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
          {/* 列头 */}
          <div className="flex items-center gap-2 px-4 py-1 bg-[#fafafa] border-b border-[#f0f0f0] text-[10px] text-[#bbb] font-medium">
            <span className="w-28 shrink-0">物料编码</span>
            <span className="flex-1">名称</span>
            <span className="w-20 text-right shrink-0">规格</span>
            <span className="w-10 text-right shrink-0">数量</span>
            <span className="w-10 shrink-0" />
          </div>
          <div className="max-h-60 overflow-y-auto divide-y divide-[#f5f5f5]">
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
                  item.level === 0 ? "text-[#262626] font-medium"
                    : item.level === 1 ? "text-[#262626] font-medium"
                    : "text-[#595959]"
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

// ─── 步骤5：��交审批 ───────────────────────────────────────────────
function Step5Submit({
  superBOM, projectInfo, orderBOMItems,
}: {
  superBOM: SuperBOMRecord
  projectInfo: ProjectInfo
  orderBOMItems: OrderBOMItem[]
}) {
  return (
    <div className="space-y-5">
      <div className="bg-[#f6ffed] border border-[#b7eb8f] rounded-lg p-4 text-xs text-[#237804]">
        <div className="flex items-center gap-2 font-medium mb-1">
          <Check className="w-4 h-4" />
          选配完成，订单BOM结构已生成，请��认后提交审批。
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
          <div key={label} className="bg-[#f5f7fa] rounded px-3 py-2">
            <div className="text-[#8c8c8c] mb-0.5">{label}</div>
            <div className="text-[#262626] font-medium">{value}</div>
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

// ─── 主弹窗 ────────────────────────────────────────────────────────
interface Props {
  open: boolean
  onClose: () => void
}

const DEFAULT_PROJECT_INFO: ProjectInfo = {
  projectNo: "", orderNo: "", businessUnit: "", createdBy: "", remark: "",
}

/** @deprecated 已迁移至 OrderBOMCreatePage（全屏页签模式），保留此导出供缓存兼容 */
export function OrderBOMCreateDialog({ open, onClose }: Props) {
  const { addRecord } = useOrderBOMStore()
  const { records: superBOMs } = useSuperBOMStore()

  const [step, setStep] = useState(1)
  const [selectedSuperBOM, setSelectedSuperBOM] = useState<SuperBOMRecord | null>(null)
  const [projectInfo, setProjectInfo] = useState<ProjectInfo>(DEFAULT_PROJECT_INFO)
  const [projectErrors, setProjectErrors] = useState<Partial<Record<keyof ProjectInfo, string>>>({})
  const [featureSelections, setFeatureSelections] = useState<Record<string, string>>({}) // itemId -> subItemId
  const [constraintErrors, setConstraintErrors] = useState<string[]>([])

  // 生成订单BOM条目
  const orderBOMItems = useMemo(() => {
    if (!selectedSuperBOM || !projectInfo.projectNo) return []
    return buildOrderBOMItems(selectedSuperBOM, featureSelections, projectInfo.projectNo)
  }, [selectedSuperBOM, featureSelections, projectInfo.projectNo])

  // 关闭&重置
  const handleClose = () => {
    setStep(1)
    setSelectedSuperBOM(null)
    setProjectInfo(DEFAULT_PROJECT_INFO)
    setProjectErrors({})
    setFeatureSelections({})
    setConstraintErrors([])
    onClose()
  }

  // 下一步校验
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
      // 约束校���：传入 bomItems 供必选约束做 featureItemId <-> BOMItem.id 的模糊匹配
      const errors = validateConstraints(
        selectedSuperBOM?.constraints ?? [],
        featureSelections,
        selectedSuperBOM?.bomItems,
      )
      setConstraintErrors(errors)
      if (errors.length) return
      setStep(4)
    } else if (step === 4) {
      setStep(5)
    }
  }

  // 提交
  const handleSubmit = () => {
    if (!selectedSuperBOM) return
    const featureSelectionsArr: FeatureSelection[] = Object.entries(featureSelections).map(([itemId, subId]) => {
      const item = selectedSuperBOM.bomItems.find(i => i.id === itemId)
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

    handleClose()
  }

  if (!open) return null

  const canNext = (() => {
    if (step === 1) return !!selectedSuperBOM
    if (step === 3) return constraintErrors.length === 0
    return true
  })()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-[720px] max-h-[88vh] flex flex-col overflow-hidden">
        {/* 顶栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e8e8e8] shrink-0">
          <h2 className="text-sm font-semibold text-[#262626]">新建订单BOM — 选配向导</h2>
          <button onClick={handleClose} className="text-[#8c8c8c] hover:text-[#262626]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 步骤条 */}
        <div className="flex items-center px-8 py-4 border-b border-[#e8e8e8] shrink-0 bg-[#f5f7fa]">
          {STEPS.map((s, idx) => {
            const isDone = step > s.key
            const isCurrent = step === s.key
            return (
              <div key={s.key} className="flex items-center flex-1">
                <div className="flex flex-col items-center gap-1">
                  <div className={cn(
                    "w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors",
                    isDone ? "bg-[#52c41a] text-white" :
                    isCurrent ? "bg-[#1677ff] text-white" :
                    "bg-[#e8e8e8] text-[#bbb]"
                  )}>
                    {isDone ? <Check className="w-3.5 h-3.5" /> : s.key}
                  </div>
                  <span className={cn(
                    "text-[10px] whitespace-nowrap",
                    isCurrent ? "text-[#1677ff] font-medium" : isDone ? "text-[#52c41a]" : "text-[#bbb]"
                  )}>
                    {s.label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className={cn(
                    "flex-1 h-px mx-2 mt-[-12px]",
                    step > s.key ? "bg-[#52c41a]" : "bg-[#e8e8e8]"
                  )} />
                )}
              </div>
            )
          })}
        </div>

        {/* 内容 */}
        <div className="flex-1 overflow-y-auto px-8 py-5">
          {step === 1 && (
            <Step1SelectSuperBOM selected={selectedSuperBOM} onSelect={setSelectedSuperBOM} />
          )}
          {step === 2 && (
            <Step2ProjectInfo data={projectInfo} onChange={d => setProjectInfo(p => ({ ...p, ...d }))} errors={projectErrors} />
          )}
          {step === 3 && selectedSuperBOM && (
            <Step3FeatureSelection
              superBOM={selectedSuperBOM}
              selections={featureSelections}
              onChange={(itemId, subId) => {
                setFeatureSelections(prev => {
                  const next = { ...prev }
                  if (subId === "") {
                    delete next[itemId]
                  } else {
                    next[itemId] = subId
                  }
                  return next
                })
                setConstraintErrors([])
              }}
              constraintErrors={constraintErrors}
            />
          )}
          {step === 4 && selectedSuperBOM && (
            <Step4Preview
              superBOM={selectedSuperBOM}
              selections={featureSelections}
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

        {/* 底部按钮 */}
        <div className="flex items-center justify-between px-8 py-4 border-t border-[#e8e8e8] bg-[#fafafa] shrink-0">
          <div className="text-xs text-[#8c8c8c]">
            {step === 1 && selectedSuperBOM && (
              <span>已选：<span className="text-[#1677ff]">{selectedSuperBOM.productName}</span></span>
            )}
            {step === 3 && selectedSuperBOM && (
              <span>已选配 {Object.keys(featureSelections).length} / {selectedSuperBOM.bomItems.filter(i => i.subItems?.length).length} 个特征项</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button variant="outline" size="sm" className="h-8 px-4 text-xs" onClick={() => setStep(s => s - 1)}>
                上一步
              </Button>
            )}
            <Button variant="outline" size="sm" className="h-8 px-4 text-xs" onClick={handleClose}>
              取消
            </Button>
            {step < 5 ? (
              <Button
                size="sm"
                className="h-8 px-5 text-xs bg-[#1677ff] hover:bg-[#0958d9] disabled:opacity-40"
                disabled={!canNext}
                onClick={handleNext}
              >
                下一步 <ChevronRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            ) : (
              <Button
                size="sm"
                className="h-8 px-5 text-xs bg-[#52c41a] hover:bg-[#389e0d]"
                onClick={handleSubmit}
              >
                提交审批
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
