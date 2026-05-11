"use client"

import { useState, useMemo } from "react"
import { ChevronLeft, CheckCircle2, Circle, ListTree, ClipboardList } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SuperBOMRecord, BOMChildItem } from "@/lib/super-bom-types"
import type { OrderBOMItem, FeatureSelection } from "@/lib/order-bom-types"

// ─────────────────────────────────────────────────────────────────────────────
// Props
// ─────────────────────────────────────────────────────────────────────────────
interface OrderBOMPreviewPageProps {
  record: SuperBOMRecord
  /** featureId -> selected subItemId[]，支持单条或多条匹配结果 */
  selections: Record<string, string[]>
  onBack: () => void
  onConfirm: (featureSelections: FeatureSelection[], bomItems: OrderBOMItem[]) => void
}

// ─────────────────────────────────────────────────────────────────────────────
// 颜色标记类型
// ─────────────────────────────────────────────────────────────────────────────
type NodeMark =
  | "config"          // 配置类（保留）— 蓝
  | "selected"        // 选配物料（替换）— 绿
  | "feature-replaced"// 特征类（已替换）— 灰删除线
  | "feature-removed" // 特征类（未选配，移除）— 红删除线
  | "fixed"           // 固定件 — 灰

interface MarkedNode {
  item: BOMChildItem
  mark: NodeMark
  depth: number
  children: MarkedNode[]
}

// ─────────────────────────────────────────────────────────────────────────────
// 数据转换：递归标记 BOM 树
// ─────────────────────────────────────────────────────────────────────────────
function markTree(
  items: BOMChildItem[],
  selections: Record<string, string[]>,
  depth: number
): MarkedNode[] {
  const result: MarkedNode[] = []

  for (const item of items) {
    if (item.materialAttr === "配置类") {
      result.push({
        item,
        mark: "config",
        depth,
        children: markTree(item.subItems ?? [], selections, depth + 1),
      })
    } else if (item.materialAttr === "特征类") {
      const selectedSubIds = selections[item.id] ?? []
      if (selectedSubIds.length > 0) {
        // 有选配：特征节点标记为已替换，所有选中子项都标记为绿
        const markedSubs: MarkedNode[] = (item.subItems ?? [])
          .filter(s => selectedSubIds.includes(s.id))
          .map(s => ({ item: s, mark: "selected" as NodeMark, depth: depth + 1, children: [] }))
        result.push({
          item,
          mark: "feature-replaced",
          depth,
          children: markedSubs,
        })
      } else {
        // 未选配：整体标记为移除
        result.push({
          item,
          mark: "feature-removed",
          depth,
          children: [],
        })
      }
    } else {
      result.push({
        item,
        mark: "fixed",
        depth,
        children: markTree(item.subItems ?? [], selections, depth + 1),
      })
    }
  }

  return result
}

// ─────────────────────────────────────────────────────────────────────────────
// 数据转换：生成订单BOM扁平列表（移除特征类节点，将选配料件替换进来）
// ─────────────────────────────────────────────────────────────────────────────
function buildOrderBOMItems(
  items: BOMChildItem[],
  selections: Record<string, string[]>,
  parentId: string | null,
  result: OrderBOMItem[],
  depth: number
): void {
  for (const item of items) {
    if (item.materialAttr === "特征类") {
      const selectedSubIds = selections[item.id] ?? []
      if (selectedSubIds.length === 0) continue // 未选配直接跳过
      // 将所有匹配的选配料件都插入当前层级
      for (const subId of selectedSubIds) {
        const selectedSub = (item.subItems ?? []).find(s => s.id === subId)
        if (!selectedSub) continue
        const newId = `obi-${selectedSub.id}`
        result.push({
          id: newId,
          parentId,
          level: depth,
          materialCode: selectedSub.materialCode,
          materialName: selectedSub.materialName,
          specification: selectedSub.specification,
          qty: selectedSub.quantity,
          unit: selectedSub.unit,
          materialAttr: selectedSub.materialAttr,
          source: "选配",
        })
      }
    } else if (item.materialAttr === "配置类") {
      const newId = `obi-${item.id}`
      result.push({
        id: newId,
        parentId,
        level: depth,
        materialCode: item.materialCode,
        materialName: item.materialName,
        specification: item.specification,
        qty: item.quantity,
        unit: item.unit,
        materialAttr: item.materialAttr,
        source: "固定",
      })
      buildOrderBOMItems(item.subItems ?? [], selections, newId, result, depth + 1)
    } else {
      // 固定件
      const newId = `obi-${item.id}`
      result.push({
        id: newId,
        parentId,
        level: depth,
        materialCode: item.materialCode,
        materialName: item.materialName,
        specification: item.specification,
        qty: item.quantity,
        unit: item.unit,
        materialAttr: item.materialAttr,
        source: "固定",
      })
      buildOrderBOMItems(item.subItems ?? [], selections, newId, result, depth + 1)
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 工具：收集 FeatureSelection 列表
// ─────────────────────────────────────────────────────────────────────────────
function buildFeatureSelections(
  items: BOMChildItem[],
  selections: Record<string, string[]>
): FeatureSelection[] {
  const result: FeatureSelection[] = []
  function walk(list: BOMChildItem[]) {
    for (const item of list) {
      if (item.materialAttr === "特征类") {
        const selectedSubIds = selections[item.id] ?? []
        for (const subId of selectedSubIds) {
          const sub = (item.subItems ?? []).find(s => s.id === subId)
          if (sub) {
            result.push({
              featureId: item.id,
              featureName: item.materialName,
              featureCode: item.materialCode,
              selectedItemId: sub.id,
              selectedItemCode: sub.materialCode,
              selectedItemName: sub.materialName,
              selectedItemSpec: sub.specification,
              qty: sub.quantity,
              unit: sub.unit,
            })
          }
        }
      } else {
        walk(item.subItems ?? [])
      }
    }
  }
  walk(items)
  return result
}

// ─────────────────────────────────────────────────────────────────────────────
// 子组件：标记树节点渲染
// ─────────────────────────────────────────────────────────────────────────────
const markConfig: Record<NodeMark, {
  dotColor: string
  labelBg: string
  labelText: string
  labelContent: string
  textClass: string
}> = {
  "config": {
    dotColor: "bg-[#1677ff]",
    labelBg: "bg-[#e6f4ff] text-[#1677ff] border border-[#91caff]",
    labelContent: "配置类（保留）",
    labelText: "text-[#1677ff]",
    textClass: "text-[#1a1a1a] font-medium",
  },
  "selected": {
    dotColor: "bg-[#52c41a]",
    labelBg: "bg-[#f6ffed] text-[#389e0d] border border-[#b7eb8f]",
    labelContent: "已选配",
    labelText: "text-[#389e0d]",
    textClass: "text-[#237804] font-medium",
  },
  "feature-replaced": {
    dotColor: "bg-[#8c8c8c]",
    labelBg: "bg-[#f5f5f5] text-[#8c8c8c] border border-[#d9d9d9]",
    labelContent: "特征类（已替换）",
    labelText: "text-[#8c8c8c]",
    textClass: "text-[#8c8c8c] line-through",
  },
  "feature-removed": {
    dotColor: "bg-[#ff4d4f]",
    labelBg: "bg-[#fff2f0] text-[#cf1322] border border-[#ffa39e]",
    labelContent: "未选配（移除）",
    labelText: "text-[#cf1322]",
    textClass: "text-[#ff4d4f] line-through",
  },
  "fixed": {
    dotColor: "bg-[#bfbfbf]",
    labelBg: "bg-[#fafafa] text-[#8c8c8c] border border-[#e5e9ef]",
    labelContent: "固定件",
    labelText: "text-[#8c8c8c]",
    textClass: "text-[#595959]",
  },
}

function TreeNodeRow({ node }: { node: MarkedNode }) {
  const cfg = markConfig[node.mark]
  return (
    <>
      <div
        className={cn(
          "flex items-center gap-2 py-2.5 px-3 border-b border-[#f0f0f0] last:border-b-0",
          node.mark === "feature-removed" ? "bg-[#fff2f0]" :
          node.mark === "selected" ? "bg-[#f6ffed]" :
          node.mark === "config" ? "bg-[#f0f7ff]" : ""
        )}
        style={{ paddingLeft: `${12 + node.depth * 20}px` }}
      >
        {/* 连线缩进 */}
        {node.depth > 0 && (
          <span className="text-[#d9d9d9] text-[11px] shrink-0">└</span>
        )}
        {/* 彩色圆点 */}
        <span className={cn("w-2 h-2 rounded-full shrink-0", cfg.dotColor)} />
        {/* 编码 */}
        <span className={cn("text-[12px] font-mono shrink-0", cfg.textClass)}>
          {node.item.materialCode}
        </span>
        {/* 名称 */}
        <span className={cn("text-[12px] flex-1 truncate", cfg.textClass)}>
          {node.item.materialName}
        </span>
        {/* 标签 */}
        <span className={cn("text-[10px] px-1.5 py-0.5 rounded shrink-0 font-medium", cfg.labelBg)}>
          {node.mark === "selected"
            ? `已选配  ${node.item.quantity}${node.item.unit}`
            : cfg.labelContent}
        </span>
      </div>
      {node.children.map(child => (
        <TreeNodeRow key={child.item.id} node={child} />
      ))}
    </>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 子组件：订单BOM扁平列表行
// ─────────────────────────────────────────────────────────────────────────────
function OrderBOMRow({ item }: { item: OrderBOMItem }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 py-2.5 px-3 border-b border-[#f0f0f0] last:border-b-0",
        item.source === "选配" ? "bg-[#f6ffed]" : item.level === 0 ? "bg-[#f0f7ff]" : ""
      )}
      style={{ paddingLeft: `${12 + item.level * 20}px` }}
    >
      {item.level > 0 && (
        <span className="text-[#d9d9d9] text-[11px] shrink-0">└</span>
      )}
      <span className={cn(
        "w-2 h-2 rounded-full shrink-0",
        item.source === "选配" ? "bg-[#52c41a]" : item.level === 0 ? "bg-[#1677ff]" : "bg-[#bfbfbf]"
      )} />
      <span className="text-[12px] font-mono text-[#1a1a1a] shrink-0">{item.materialCode}</span>
      <span className="text-[12px] text-[#1a1a1a] flex-1 truncate">{item.materialName}</span>
      <span className={cn(
        "text-[10px] shrink-0",
        item.source === "选配" ? "text-[#389e0d]" : "text-[#8c8c8c]"
      )}>
        {item.qty}{item.unit}
      </span>
      {item.source === "选配" && (
        <span className="text-[10px] bg-[#f6ffed] text-[#389e0d] border border-[#b7eb8f] px-1.5 py-0.5 rounded shrink-0">
          选配件
        </span>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 主组件
// ─────────────────────────────────────────────────────────────────────────────
export function OrderBOMPreviewPage({
  record,
  selections,
  onBack,
  onConfirm,
}: OrderBOMPreviewPageProps) {
  const [activeTab, setActiveTab] = useState<"super" | "order">("super")

  // 计算标记树（左侧）
  const markedTree = useMemo(
    () => markTree(record.bomItems, selections, 0),
    [record.bomItems, selections]
  )

  // 计算订单BOM扁平列表（右侧）
  const orderBOMItems = useMemo(() => {
    const items: OrderBOMItem[] = []
    // 顶级节点：超级BOM本身作为根
    items.push({
      id: "obi-root",
      parentId: null,
      level: 0,
      materialCode: record.parentMaterialCode,
      materialName: record.parentMaterialName,
      specification: "",
      qty: 1,
      unit: "件",
      materialAttr: "配置类",
      source: "固定",
    })
    buildOrderBOMItems(record.bomItems, selections, "obi-root", items, 1)
    return items
  }, [record, selections])

  // 选配汇总
  const featureSelections = useMemo(
    () => buildFeatureSelections(record.bomItems, selections),
    [record.bomItems, selections]
  )

  // 按特征组维度统计（一个特征组可能对应多条 subId）
  const selectedCount = Object.keys(selections).length
  const totalFeatureCount = useMemo(() => {
    let count = 0
    function walk(items: typeof record.bomItems) {
      for (const item of items) {
        if (item.materialAttr === "特征类") count++
        else walk(item.subItems ?? [])
      }
    }
    walk(record.bomItems)
    return count
  }, [record.bomItems])
  const selectedCodes = featureSelections.map(f => f.selectedItemCode).join("、")

  return (
    <div className="flex flex-col h-full bg-[#f5f7fa]">
      {/* 顶部栏 */}
      <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-[#e5e9ef] shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-[13px] text-[#1677ff] hover:opacity-80 transition-opacity"
        >
          <ChevronLeft className="h-4 w-4" />
          返回
        </button>
        <div className="h-4 w-px bg-[#e5e9ef]" />
        <span className="text-[14px] font-semibold text-[#1a1a1a]">{record.productName}</span>
        <span className="text-[12px] text-[#8c8c8c]">{record.bomCode}</span>
        <div className="flex-1" />
        <span className="text-[12px] text-[#8c8c8c]">
          共 <span className="text-[#1a1a1a] font-medium">{totalFeatureCount}</span> 个配置项
        </span>
        <span className={cn(
          "text-[12px] font-semibold",
          selectedCount === totalFeatureCount && totalFeatureCount > 0
            ? "text-[#52c41a]"
            : "text-[#faad14]"
        )}>
          已选 {selectedCount} / {totalFeatureCount}
        </span>
        <button
          onClick={() => onConfirm(featureSelections, orderBOMItems)}
          className="flex items-center gap-1.5 bg-[#1677ff] hover:bg-[#0958d9] text-white text-[13px] font-medium px-4 py-2 rounded-md transition-colors"
        >
          <CheckCircle2 className="h-4 w-4" />
          生成订单BOM
        </button>
      </div>

      {/* 图例 */}
      <div className="flex items-center gap-4 px-4 py-2 bg-white border-b border-[#e5e9ef] shrink-0">
        <span className="text-[11px] text-[#8c8c8c]">图例：</span>
        {(["config", "selected", "feature-removed", "fixed"] as NodeMark[]).map(mark => (
          <div key={mark} className="flex items-center gap-1.5">
            <span className={cn("w-2 h-2 rounded-full", markConfig[mark].dotColor)} />
            <span className="text-[11px] text-[#595959]">{markConfig[mark].labelContent}</span>
          </div>
        ))}
      </div>

      {/* 标签切换 */}
      <div className="flex border-b border-[#e5e9ef] bg-white shrink-0">
        <button
          onClick={() => setActiveTab("super")}
          className={cn(
            "flex items-center gap-2 px-5 py-3 text-[13px] font-medium border-b-2 transition-colors",
            activeTab === "super"
              ? "border-[#1677ff] text-[#1677ff]"
              : "border-transparent text-[#595959] hover:text-[#1677ff]"
          )}
        >
          <ListTree className="h-4 w-4" />
          超级BOM结构（标记选配）
        </button>
        <button
          onClick={() => setActiveTab("order")}
          className={cn(
            "flex items-center gap-2 px-5 py-3 text-[13px] font-medium border-b-2 transition-colors",
            activeTab === "order"
              ? "border-[#1677ff] text-[#1677ff]"
              : "border-transparent text-[#595959] hover:text-[#1677ff]"
          )}
        >
          <ClipboardList className="h-4 w-4" />
          订单BOM结构（生成结果）
        </button>
      </div>

      {/* 内容区 */}
      <div className="flex-1 overflow-auto p-4">
        <div className="bg-white rounded-lg border border-[#e5e9ef] overflow-hidden">
          {activeTab === "super" ? (
            markedTree.length > 0 ? (
              markedTree.map(node => (
                <TreeNodeRow key={node.item.id} node={node} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-[#bfbfbf]">
                <Circle className="h-8 w-8 mb-2" />
                <span className="text-[13px]">暂无BOM结构数据</span>
              </div>
            )
          ) : (
            orderBOMItems.length > 0 ? (
              orderBOMItems.map(item => (
                <OrderBOMRow key={item.id} item={item} />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-[#bfbfbf]">
                <Circle className="h-8 w-8 mb-2" />
                <span className="text-[13px]">暂无生成结果</span>
              </div>
            )
          )}
        </div>
      </div>

      {/* 底部确认栏 */}
      <div className={cn(
        "flex items-center gap-3 px-4 py-3 border-t shrink-0",
        selectedCount === totalFeatureCount && totalFeatureCount > 0
          ? "bg-[#f6ffed] border-[#b7eb8f]"
          : "bg-white border-[#e5e9ef]"
      )}>
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-[13px] text-[#595959] hover:text-[#1677ff] border border-[#e5e9ef] hover:border-[#1677ff] rounded-md px-3 py-1.5 transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          返回上一步
        </button>
        {selectedCount > 0 && selectedCount === totalFeatureCount ? (
          <>
            <CheckCircle2 className="h-4 w-4 text-[#52c41a] shrink-0" />
            <span className="text-[13px] text-[#237804] font-medium">
              所有配置项已选配完成
            </span>
            <span className="text-[12px] text-[#52c41a]">
              共 {selectedCount} 项 · {selectedCodes}
            </span>
          </>
        ) : selectedCount > 0 ? (
          <>
            <CheckCircle2 className="h-4 w-4 text-[#1677ff] shrink-0" />
            <span className="text-[13px] text-[#1677ff] font-medium">
              已选配 {selectedCount} / {totalFeatureCount} 项
            </span>
            <span className="text-[12px] text-[#8c8c8c]">
              未选配的特征项已在订单BOM中移除
            </span>
          </>
        ) : (
          <span className="text-[13px] text-[#8c8c8c]">未选配任何特征项，所有特征节点将从订单BOM中移除</span>
        )}
        <div className="flex-1" />
        <button
          onClick={() => onConfirm(featureSelections, orderBOMItems)}
          className={cn(
            "flex items-center gap-1.5 text-white text-[13px] font-medium px-5 py-2 rounded-md transition-colors",
            selectedCount === totalFeatureCount && totalFeatureCount > 0
              ? "bg-[#52c41a] hover:bg-[#389e0d]"
              : "bg-[#1677ff] hover:bg-[#0958d9]"
          )}
        >
          <CheckCircle2 className="h-4 w-4" />
          生成订单BOM
        </button>
      </div>
    </div>
  )
}
