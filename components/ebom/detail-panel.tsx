"use client"

import { useState } from "react"
import { X, ChevronRight, ChevronDown, Plus, Trash2, Edit, FolderOpen, FileText, Box } from "lucide-react"

// ── 树形结构组件 ─────────────────────────────────────────────────

interface BOMStructureTreeProps {
  root: EBOMRecord
  childEBOMRecords: EBOMRecord[]
  bomItems: BOMItem[]
  getChildBOMItems: (ebomId: string) => BOMItem[]
  onAddBOMItem: () => void
  onEditBOMItem: (item: BOMItem) => void
  onDeleteBOMItem: (id: string) => void
}

function BOMStructureTree({ root, childEBOMRecords, bomItems, getChildBOMItems, onAddBOMItem, onEditBOMItem, onDeleteBOMItem }: BOMStructureTreeProps) {
  const rootStatus = bomStatusMap[root.bomStatus]

  // 展开状态：根节点默认展开，每个子 EBOM 单独控制
  const [rootExpanded, setRootExpanded] = useState(true)
  const [expandedChildren, setExpandedChildren] = useState<Record<string, boolean>>(
    Object.fromEntries(childEBOMRecords.map(c => [c.id, true]))
  )

  const toggleChild = (id: string) =>
    setExpandedChildren(prev => ({ ...prev, [id]: !prev[id] }))

  const hasChildren = childEBOMRecords.length > 0 || bomItems.length > 0

  return (
    <div className="p-3 select-none">
      {/* 根节点 */}
      <div
        className="flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-[#f5f7fa] cursor-pointer group"
        onClick={() => setRootExpanded(v => !v)}
      >
        {hasChildren ? (
          rootExpanded
            ? <ChevronDown className="h-3.5 w-3.5 text-[#999] shrink-0" />
            : <ChevronRight className="h-3.5 w-3.5 text-[#999] shrink-0" />
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        <Box className="h-3.5 w-3.5 text-[#4a90d9] shrink-0" />
        <span className="text-xs font-medium text-[#1677ff] font-mono">{root.materialCode}</span>
        <span className="text-xs text-[#555] truncate max-w-[120px]" title={root.materialName}>{root.materialName}</span>
        <span
          className="ml-auto px-1.5 py-0.5 rounded text-[10px] shrink-0"
          style={{ color: rootStatus.color, backgroundColor: rootStatus.bgColor }}
        >
          {rootStatus.label}
        </span>
      </div>

      {/* 根节点展开内容 */}
      {rootExpanded && (
        <div className="ml-4 border-l border-dashed border-[#d9d9d9]">

          {/* 子级 EBOM */}
          {childEBOMRecords.map((child, ci) => {
            const cs = bomStatusMap[child.bomStatus]
            const isLast = ci === childEBOMRecords.length - 1 && bomItems.length === 0
            return (
              <div key={child.id}>
                {/* 子 EBOM 行 */}
                <div className="flex items-start">
                  {/* 连接线 */}
                  <div className="flex flex-col items-center shrink-0" style={{ width: 16 }}>
                    <div className="w-4 h-4 border-b border-l border-dashed border-[#d9d9d9]" />
                    {!isLast && <div className="w-px flex-1 bg-dashed border-l border-dashed border-[#d9d9d9]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className="flex items-center gap-1.5 px-2 py-1.5 rounded hover:bg-[#f5f7fa] cursor-pointer"
                      onClick={() => toggleChild(child.id)}
                    >
                      {expandedChildren[child.id]
                        ? <ChevronDown className="h-3.5 w-3.5 text-[#999] shrink-0" />
                        : <ChevronRight className="h-3.5 w-3.5 text-[#999] shrink-0" />
                      }
                      <FolderOpen className="h-3.5 w-3.5 text-[#fa8c16] shrink-0" />
                      <span className="text-xs text-[#1677ff] font-mono">{child.materialCode}</span>
                      <span className="text-xs text-[#555] truncate max-w-[100px]" title={child.materialName}>{child.materialName}</span>
                      <span
                        className="ml-auto px-1.5 py-0.5 rounded text-[10px] shrink-0"
                        style={{ color: cs.color, backgroundColor: cs.bgColor }}
                      >
                        {cs.label}
                      </span>
                    </div>

                    {/* 子 EBOM 展开：仅显示物料子项 */}
                    {expandedChildren[child.id] && (() => {
                      const childItems = getChildBOMItems(child.id)
                      return (
                        <div className="ml-4 border-l border-dashed border-[#d9d9d9]">
                          {childItems.map((bi) => (
                            <div key={bi.id} className="flex items-start">
                              <div className="shrink-0" style={{ width: 16 }}>
                                <div className="w-4 h-4 border-b border-l border-dashed border-[#e8e8e8]" />
                              </div>
                              <div className="flex items-center gap-1.5 flex-1 min-w-0 px-2 py-1 hover:bg-[#fafafa] rounded">
                                <FileText className="h-3 w-3 text-[#bbb] shrink-0" />
                                <span className="text-[11px] text-[#4a90d9] font-mono shrink-0">{bi.materialCode}</span>
                                <span className="text-[11px] text-[#555] truncate" title={bi.materialName}>{bi.materialName}</span>
                                <span className="text-[11px] text-[#999] ml-auto shrink-0">×{bi.quantity} {bi.unit}</span>
                              </div>
                            </div>
                          ))}
                          {childItems.length === 0 && (
                            <div className="flex items-start">
                              <div className="shrink-0" style={{ width: 16 }}>
                                <div className="w-4 h-4 border-b border-l border-dashed border-[#e8e8e8]" />
                              </div>
                              <span className="text-[11px] text-[#bbb] px-2 py-1">暂无物料子项</span>
                            </div>
                          )}
                        </div>
                      )
                    })()}
                  </div>
                </div>
              </div>
            )
          })}

          {/* 物料子项区块 */}
          <div className="flex items-start">
            <div className="shrink-0" style={{ width: 16 }}>
              <div className="w-4 h-4 border-b border-l border-dashed border-[#d9d9d9]" />
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <div className="flex items-center gap-1.5 px-2 py-1.5">
                <Plus
                  className="h-3.5 w-3.5 text-[#4a90d9] cursor-pointer hover:text-[#1677ff]"
                  onClick={onAddBOMItem}
                />
                <span className="text-xs text-[#999]">物料子项</span>
                <span className="text-[10px] text-[#bbb]">({bomItems.length})</span>
              </div>
              {bomItems.length > 0 && (
                <div className="ml-4 border-l border-dashed border-[#e8e8e8]">
                  {bomItems.map((bi, idx) => (
                    <div key={bi.id} className="flex items-start">
                      <div className="shrink-0" style={{ width: 16 }}>
                        <div className="w-4 h-4 border-b border-l border-dashed border-[#e8e8e8]" />
                      </div>
                      <div className="flex items-center gap-1.5 flex-1 min-w-0 px-2 py-1 hover:bg-[#fafafa] rounded group">
                        <FileText className="h-3 w-3 text-[#bbb] shrink-0" />
                        <span className="text-[11px] text-[#4a90d9] font-mono">{bi.materialCode}</span>
                        <span className="text-[11px] text-[#555] truncate" title={bi.materialName}>{bi.materialName}</span>
                        <span className="text-[11px] text-[#999] ml-1 shrink-0">×{bi.quantity} {bi.unit}</span>
                        <div className="ml-auto flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <button className="text-[#4a90d9] hover:text-[#1677ff]" onClick={() => onEditBOMItem(bi)}>
                            <Edit className="h-3 w-3" />
                          </button>
                          <button className="text-[#ff4d4f] hover:text-[#d9363e]" onClick={() => onDeleteBOMItem(bi.id)}>
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  )
}

// ── 主组件 ───────────────────────────────────────────────────────

import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  type EBOMRecord,
  type BOMItem,
  bomStatusMap,
  checkoutStatusMap,
} from "@/lib/ebom-types"
import { FlowVisualization } from "@/components/workflow/flow-visualization"
import type { WorkflowInstance, WorkflowNode } from "@/lib/workflow-store"

interface EBOMDetailPanelProps {
  item: EBOMRecord
  bomItems: BOMItem[]
  childEBOMRecords: EBOMRecord[]
  getChildBOMItems: (ebomId: string) => BOMItem[]
  workflow?: WorkflowInstance | null
  onClose: () => void
  onEditBOMItem: (item: BOMItem) => void
  onAddBOMItem: () => void
  onDeleteBOMItem: (itemId: string) => void
  onWorkflowNodeClick?: (node: WorkflowNode) => void
  onApproveECR?: () => void
  onApproveECN?: () => void
  onReject?: () => void
}

export function EBOMDetailPanel({
  item,
  bomItems,
  childEBOMRecords,
  getChildBOMItems,
  workflow,
  onClose,
  onEditBOMItem,
  onAddBOMItem,
  onDeleteBOMItem,
  onWorkflowNodeClick,
  onApproveECR,
  onApproveECN,
  onReject,
}: EBOMDetailPanelProps) {
  const [activeTab, setActiveTab] = useState("info")
  const statusInfo = bomStatusMap[item.bomStatus]
  const checkoutInfo = checkoutStatusMap[item.checkoutStatus]

  return (
    <div className="w-full bg-white flex flex-col flex-1 min-h-0 overflow-y-auto">
      {/* 头部 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e9ef] bg-[#fafbfc] shrink-0">
        <div className="flex items-center gap-2">
          <ChevronRight className="h-4 w-4 text-[#999]" />
          <span className="font-medium text-[#333]">BOM详情</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-[#999] hover:text-[#333] hover:bg-[#f0f0f0]"
          onClick={(e) => {
            e.stopPropagation()
            onClose()
          }}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* 标签页 */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="w-full justify-start h-10 bg-white border-b border-[#e5e9ef] rounded-none px-2 shrink-0">
          <TabsTrigger 
            value="info" 
            className="data-[state=active]:bg-transparent data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
          >
            基本信息
          </TabsTrigger>
          <TabsTrigger 
            value="structure" 
            className="data-[state=active]:bg-transparent data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
          >
            BOM结构
          </TabsTrigger>
          <TabsTrigger 
            value="history" 
            className="data-[state=active]:bg-transparent data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
          >
            变更历史
          </TabsTrigger>
          <TabsTrigger 
            value="flow" 
            className="data-[state=active]:bg-transparent data-[state=active]:text-[#4a90d9] data-[state=active]:border-b-2 data-[state=active]:border-[#4a90d9] rounded-none"
          >
            流程信息
          </TabsTrigger>
        </TabsList>

        {/* 基本信息 */}
        <TabsContent value="info" className="flex-1 overflow-auto p-4 m-0">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#999] block mb-1">物料编码</label>
                <div className="text-sm text-[#333] font-medium">{item.materialCode}</div>
              </div>
              <div>
                <label className="text-xs text-[#999] block mb-1">物料名称</label>
                <div className="text-sm text-[#333]">{item.materialName}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#999] block mb-1">BOM状态</label>
                <span 
                  className="px-2 py-0.5 rounded text-xs inline-block"
                  style={{ 
                    color: statusInfo.color, 
                    backgroundColor: statusInfo.bgColor,
                    border: `1px solid ${statusInfo.color}20`
                  }}
                >
                  {statusInfo.label}
                </span>
              </div>
              <div>
                <label className="text-xs text-[#999] block mb-1">检出状态</label>
                <span className="flex items-center gap-1 text-sm">
                  <span 
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: checkoutInfo.color }}
                  ></span>
                  <span style={{ color: checkoutInfo.color }}>{checkoutInfo.label}</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#999] block mb-1">ERP版本号</label>
                <div className="text-sm text-[#333]">{item.erpVersion || '-'}</div>
              </div>
              <div>
                <label className="text-xs text-[#999] block mb-1">修订版</label>
                <div className="text-sm text-[#333]">{item.revisionVersion || '-'}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#999] block mb-1">过程版</label>
                <div className="text-sm text-[#333]">{item.processVersion || '-'}</div>
              </div>
              <div>
                <label className="text-xs text-[#999] block mb-1">是否生效</label>
                <div className="text-sm text-[#333]">{item.isEffective ? '是' : '否'}</div>
              </div>
            </div>

            <div className="border-t border-[#e5e9ef] pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-[#999] block mb-1">规格型号</label>
                  <div className="text-sm text-[#333]">{item.specModel || '-'}</div>
                </div>
                <div>
                  <label className="text-xs text-[#999] block mb-1">品牌</label>
                  <div className="text-sm text-[#333]">{item.brand || '-'}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#999] block mb-1">材质</label>
                <div className="text-sm text-[#333]">{item.material || '-'}</div>
              </div>
              <div>
                <label className="text-xs text-[#999] block mb-1">表面处理</label>
                <div className="text-sm text-[#333]">{item.surfaceTreatment || '-'}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-[#999] block mb-1">热处理</label>
                <div className="text-sm text-[#333]">{item.heatTreatment || '-'}</div>
              </div>
              <div>
                <label className="text-xs text-[#999] block mb-1">旧物料编码</label>
                <div className="text-sm text-[#333]">{item.oldMaterialCode || '-'}</div>
              </div>
            </div>

            <div className="border-t border-[#e5e9ef] pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-[#999] block mb-1">创建日期</label>
                  <div className="text-sm text-[#333]">{item.createDate}</div>
                </div>
                <div>
                  <label className="text-xs text-[#999] block mb-1">���新日期</label>
                  <div className="text-sm text-[#333]">{item.updateDate}</div>
                </div>
              </div>
            </div>

            {item.remark && (
              <div className="border-t border-[#e5e9ef] pt-4">
                <label className="text-xs text-[#999] block mb-1">备注</label>
                <div className="text-sm text-[#333] p-2 bg-[#fafbfc] rounded">{item.remark}</div>
              </div>
            )}
          </div>
        </TabsContent>

        {/* BOM结构 */}
        <TabsContent value="structure" className="flex-1 overflow-auto m-0">
          <BOMStructureTree
            root={item}
            childEBOMRecords={childEBOMRecords}
            bomItems={bomItems}
            getChildBOMItems={getChildBOMItems}
            onAddBOMItem={onAddBOMItem}
            onEditBOMItem={onEditBOMItem}
            onDeleteBOMItem={onDeleteBOMItem}
          />
        </TabsContent>

        {/* 变更历史 */}
        <TabsContent value="history" className="flex-1 overflow-auto p-4 m-0">
          <div className="space-y-3">
            <div className="border-l-2 border-[#4a90d9] pl-3 py-1">
              <div className="text-sm text-[#333]">创建BOM</div>
              <div className="text-xs text-[#999] mt-1">{item.createDate} 系统管理员</div>
            </div>
            {item.bomStatus !== 'created' && (
              <div className="border-l-2 border-[#52c41a] pl-3 py-1">
                <div className="text-sm text-[#333]">提交审核</div>
                <div className="text-xs text-[#999] mt-1">{item.updateDate} 系统管理员</div>
              </div>
            )}
            {item.bomStatus === 'released' && (
              <div className="border-l-2 border-[#1890ff] pl-3 py-1">
                <div className="text-sm text-[#333]">审核通过并发布</div>
                <div className="text-xs text-[#999] mt-1">{item.updateDate} 系统管理员</div>
              </div>
            )}
            {item.bomStatus === 'rejected' && (
              <div className="border-l-2 border-[#ff4d4f] pl-3 py-1">
                <div className="text-sm text-[#333]">审核���回</div>
                <div className="text-xs text-[#999] mt-1">{item.updateDate} 系统管理员</div>
              </div>
            )}
          </div>
        </TabsContent>
        {/* 流程信息 */}
        <TabsContent value="flow" className="flex-1 overflow-auto m-0">
          {workflow ? (
            <FlowVisualization
              workflow={workflow}
              onNodeClick={onWorkflowNodeClick}
              onApproveECR={onApproveECR}
              onApproveECN={onApproveECN}
              onReject={onReject}
            />
          ) : (
            <div className="flex items-center justify-center h-40 text-[#999] text-sm">
              暂无关联流程
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
