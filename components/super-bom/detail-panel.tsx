"use client"

import { useState } from "react"
import { X, ChevronDown, ChevronRight, CheckCircle2, Clock, XCircle, AlertCircle, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { SuperBOMRecord, BOMChildItem, ConfigConstraint, AttributeConstraint } from "@/lib/super-bom-types"

const STATUS_BADGE: Record<string, string> = {
  创建中: "bg-[#f5f5f5] text-[#666] border-[#d9d9d9]",
  已发布: "bg-[#f6ffed] text-[#389e0d] border-[#b7eb8f]",
  已禁用: "bg-[#fff7e6] text-[#d46b08] border-[#ffd591]",
  已废弃: "bg-[#fff0f0] text-[#cf1322] border-[#ffa39e]",
  生效: "bg-[#f6ffed] text-[#389e0d] border-[#b7eb8f]",
  归档: "bg-[#f0f0f0] text-[#888] border-[#d9d9d9]",
  作废: "bg-[#fff0f0] text-[#cf1322] border-[#ffa39e]",
}

const CONSTRAINT_COLOR: Record<string, string> = {
  互斥: "bg-red-50 text-red-600 border-red-200",
  依赖: "bg-blue-50 text-blue-600 border-blue-200",
  必选: "bg-orange-50 text-orange-600 border-orange-200",
  与条件: "bg-purple-50 text-purple-600 border-purple-200",
  或条件: "bg-cyan-50 text-cyan-600 border-cyan-200",
}

const ATTR_COLOR: Record<string, string> = {
  配置类: "bg-purple-50 text-purple-700",
  特征类: "bg-blue-50 text-blue-700",
  外购: "bg-green-50 text-green-700",
  自制: "bg-orange-50 text-orange-700",
  虚项: "bg-gray-50 text-gray-600",
}

function BOMTreeRow({ item, depth = 0 }: { item: BOMChildItem; depth?: number }) {
  const [open, setOpen] = useState(true)
  const hasChildren = item.subItems && item.subItems.length > 0

  return (
    <>
      <tr className={cn(
        "border-b border-[#f5f5f5] hover:bg-[#fafafa] text-xs",
        item.configAttr === "固定" ? "bg-[#fafffe]" : ""
      )}>
        <td className="py-2 px-2">
          <div className="flex items-center" style={{ paddingLeft: depth * 16 }}>
            {hasChildren ? (
              <button onClick={() => setOpen(!open)} className="mr-1 text-[#999] hover:text-[#555]">
                {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </button>
            ) : (
              <span className="mr-1 w-3.5 inline-block" />
            )}
            <span className={cn("inline-block px-1.5 py-0.5 rounded text-[10px] mr-2 whitespace-nowrap", ATTR_COLOR[item.materialAttr])}>
              {item.materialAttr}
            </span>
            <span className="font-mono text-[#4a90d9]">{item.materialCode}</span>
          </div>
        </td>
        <td className="py-2 px-2 text-[#333]">{item.materialName}</td>
        <td className="py-2 px-2 text-[#666] text-center">{item.quantity}</td>
        <td className="py-2 px-2 text-[#666] text-center">{item.unit}</td>
        <td className="py-2 px-2">
          {item.ratio !== undefined && (
            <span className="text-[#4a90d9]">{item.ratio}%</span>
          )}
        </td>
        <td className="py-2 px-2">
          <span className={cn(
            "inline-block px-1.5 py-0.5 rounded border text-[10px]",
            item.configAttr === "固定"
              ? "bg-[#f5f5f5] text-[#666] border-[#d9d9d9]"
              : item.configAttr === "可替换"
              ? "bg-[#fff7e6] text-[#d46b08] border-[#ffd591]"
              : item.configAttr === "可选择"
              ? "bg-[#e6f4ff] text-[#0958d9] border-[#91caff]"
              : "bg-[#f9f0ff] text-[#531dab] border-[#d3adf7]"
          )}>
            {item.configAttr}
          </span>
        </td>
        <td className="py-2 px-2 text-[#999] max-w-[140px] truncate" title={item.remark}>{item.remark}</td>
      </tr>
      {open && hasChildren && item.subItems!.map(child => (
        <BOMTreeRow key={child.id} item={child} depth={depth + 1} />
      ))}
    </>
  )
}

interface DetailPanelProps {
  record: SuperBOMRecord
  onClose: () => void
  onNewVersion: () => void
}

export function SuperBOMDetailPanel({ record, onClose, onNewVersion }: DetailPanelProps) {
  const latestApproval = record.approvalRecords[record.approvalRecords.length - 1]

  return (
    <div className="w-[480px] bg-white border-l border-[#e5e9ef] flex flex-col shrink-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e9ef] bg-[#fafafa]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-[13px] text-[#222] truncate">{record.productName}</span>
          <span className={cn(
            "inline-block px-2 py-0.5 rounded border text-[10px] font-medium shrink-0",
            STATUS_BADGE[record.status]
          )}>
            {record.status}
          </span>
        </div>
        <button onClick={onClose} className="text-[#999] hover:text-[#555] shrink-0 ml-2">
          <X className="h-4 w-4" />
        </button>
      </div>

      <Tabs defaultValue="info" className="flex flex-col flex-1 overflow-hidden">
        <TabsList className="px-4 pt-1 pb-0 bg-white border-b border-[#e5e9ef] rounded-none justify-start gap-0 h-auto shrink-0">
          {["info", "bom", "constraint", "version", "approval"].map(tab => {
            const labels: Record<string, string> = {
              info: "基本信息", bom: "BOM结构", constraint: "配置规则",
              version: "版本历史", approval: "审批记录",
            }
            return (
              <TabsTrigger
                key={tab}
                value={tab}
                className="rounded-none text-xs px-4 py-2.5 border-b-2 border-transparent data-[state=active]:border-[#4a90d9] data-[state=active]:text-[#4a90d9] data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                {labels[tab]}
              </TabsTrigger>
            )
          })}
        </TabsList>

        {/* 基本信息 */}
        <TabsContent value="info" className="flex-1 overflow-y-auto p-4 mt-0 space-y-3">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs">
            {[
              ["BOM编码", record.bomCode],
              ["当前版本", record.currentVersion],
              ["产品分类", record.categoryName || "—"],
              ["顶级节点编码", record.parentMaterialCode],
              ["顶级节点名称", record.parentMaterialName],
              ["物料属性", record.parentMaterialAttr],
              ["所属部门", record.department],
              ["负责人", record.responsible],
              ["创建人", record.createdBy],
              ["创建时间", record.createdAt],
              ["更新时间", record.updatedAt],
              ["是否有订单BOM", record.hasOrderBOM ? "是" : "否"],
            ].map(([label, value]) => (
              <div key={label}>
                <span className="text-[#999]">{label}：</span>
                <span className="text-[#333] font-medium">{value}</span>
              </div>
            ))}
          </div>
          <div className="pt-1">
            <span className="text-[11px] text-[#999]">备注：</span>
            <p className="text-xs text-[#555] mt-1 leading-relaxed">{record.remark || "—"}</p>
          </div>
        </TabsContent>

        {/* BOM结构 */}
        <TabsContent value="bom" className="flex-1 overflow-y-auto mt-0 p-0">
          <div className="px-4 py-2 border-b border-[#f0f0f0] flex items-center justify-between">
            <span className="text-xs text-[#555] font-medium">BOM结构树（版本 {record.currentVersion}）</span>
            <span className="text-[11px] text-[#aaa]">共 {record.bomItems.length} 个子项</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[640px]">
              <thead>
                <tr className="bg-[#f5f7fa] border-b border-[#e5e9ef]">
                  {["物料编码 / 属性", "物料名称", "用量", "单位", "比例", "配置属性", "备注"].map(h => (
                    <th key={h} className="px-2 py-2 text-left font-medium text-[#555] whitespace-nowrap text-[11px]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {record.bomItems.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-[#bbb] text-xs">暂无子项物料</td>
                  </tr>
                )}
                {record.bomItems.map(item => (
                  <BOMTreeRow key={item.id} item={item} depth={0} />
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* 配置规则 */}
        <TabsContent value="constraint" className="flex-1 overflow-y-auto mt-0 p-4 space-y-3">
          {/* 属性约束规则（新） */}
          {(record.attributeConstraints ?? []).length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-semibold text-[#333]">属性约束规则</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#e6f4ff] text-[#0958d9]">
                  {(record.attributeConstraints ?? []).filter(a => a.isActive).length} 条启用
                </span>
              </div>
              {(record.attributeConstraints ?? []).map((ac: AttributeConstraint) => {
                // 兼容新旧格式
                const conditions = ac.conditions && ac.conditions.length > 0
                  ? ac.conditions
                  : ac.condFeatureId
                    ? [{ id: "compat", featureId: ac.condFeatureId, featureCode: ac.condFeatureCode ?? "", attrKey: ac.condAttrKey ?? "", attrValue: ac.condAttrValue ?? "" }]
                    : []
                const targets = ac.targets && ac.targets.length > 0
                  ? ac.targets
                  : ac.tgtFeatureId
                    ? [{ id: "compat", featureId: ac.tgtFeatureId, featureCode: ac.tgtFeatureCode ?? "", attrKey: ac.tgtAttrKey ?? "", attrValue: ac.tgtAttrValue ?? "" }]
                    : []
                return (
                  <div
                    key={ac.id}
                    className={cn(
                      "border rounded-lg overflow-hidden text-xs transition-opacity",
                      !ac.isActive && "opacity-50",
                      ac.effect === "仅允许" ? "border-[#b7eb8f]" : "border-[#ffccc7]"
                    )}
                  >
                    {/* 规则头 */}
                    <div className={cn(
                      "flex items-center gap-2 px-3 py-1.5 border-b",
                      ac.effect === "仅允许" ? "bg-[#f6ffed] border-[#b7eb8f]" : "bg-[#fff1f0] border-[#ffccc7]"
                    )}>
                      <span className={cn(
                        "text-[10px] font-medium px-1.5 py-0.5 rounded border shrink-0",
                        ac.effect === "仅允许"
                          ? "bg-[#d9f7be] text-[#389e0d] border-[#b7eb8f]"
                          : "bg-[#ffa39e] bg-opacity-30 text-[#cf1322] border-[#ffccc7]"
                      )}>{ac.effect}</span>
                      <span className="font-medium text-[#333] flex-1 truncate">{ac.name || "（未命名规则）"}</span>
                      {!ac.isActive && <span className="text-[10px] text-[#bbb] shrink-0">已停用</span>}
                    </div>
                    {/* 规则体 */}
                    <div className="px-3 py-2.5 bg-white space-y-2">
                      {/* 条件列表 */}
                      <div className="space-y-1">
                        {conditions.map((cond, ci) => (
                          <div key={cond.id} className="flex items-center gap-1.5">
                            {ci > 0 && (
                              <span className={cn(
                                "text-[9px] font-bold px-1 py-0.5 rounded shrink-0",
                                (ac.conditionLogic ?? "AND") === "AND"
                                  ? "bg-[#e6f4ff] text-[#1677ff]"
                                  : "bg-[#fff7e6] text-[#d46b08]"
                              )}>
                                {ac.conditionLogic ?? "AND"}
                              </span>
                            )}
                            {ci === 0 && <span className="text-[11px] text-[#8c8c8c] shrink-0">���</span>}
                            <div className="flex-1 flex items-center gap-1 bg-[#f8faff] border border-[#dce8ff] rounded px-2 py-1">
                              <span className="font-mono text-[#1677ff] text-[10px]">{cond.featureCode || cond.featureId}</span>
                              <span className="text-[#bbb]">·</span>
                              <span className="text-[#595959]">{cond.attrKey}</span>
                              <span className="text-[#bbb]">=</span>
                              <span className="font-medium text-[#333]">{cond.attrValue}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* 分隔箭头 */}
                      <div className="flex items-center gap-2">
                        <div className="flex-1 border-t border-dashed border-[#e5e9ef]" />
                        <span className={cn(
                          "text-[10px] font-medium px-2 py-0.5 rounded-full border",
                          ac.effect === "仅允许"
                            ? "text-[#389e0d] border-[#b7eb8f]"
                            : "text-[#cf1322] border-[#ffccc7]"
                        )}>→ {ac.effect}</span>
                        <div className="flex-1 border-t border-dashed border-[#e5e9ef]" />
                      </div>
                      {/* 目标列表 */}
                      <div className="space-y-1">
                        {targets.map((tgt, ti) => (
                          <div key={tgt.id} className="flex items-center gap-1.5">
                            {ti === 0 && <span className="text-[11px] text-[#8c8c8c] shrink-0">则</span>}
                            {ti > 0 && <span className="text-[11px] text-[#8c8c8c] shrink-0">及</span>}
                            <div className={cn(
                              "flex-1 flex items-center gap-1 border rounded px-2 py-1",
                              ac.effect === "仅允许" ? "bg-[#f6ffed] border-[#b7eb8f]" : "bg-[#fff1f0] border-[#ffccc7]"
                            )}>
                              <span className="font-mono text-[#1677ff] text-[10px]">{tgt.featureCode || tgt.featureId}</span>
                              <span className="text-[#bbb]">·</span>
                              <span className="text-[#595959]">{tgt.attrKey}</span>
                              <span className="text-[#bbb]">=</span>
                              <span className="font-medium text-[#333]">{tgt.attrValue}</span>
                              <span className={cn(
                                "ml-auto text-[9px] px-1 py-0.5 rounded shrink-0",
                                ac.effect === "仅允许" ? "bg-[#d9f7be] text-[#389e0d]" : "bg-[#ffa39e] bg-opacity-40 text-[#cf1322]"
                              )}>{ac.effect}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                      {ac.description && (
                        <p className="text-[#999] text-[11px] border-t border-[#f5f5f5] pt-1.5">{ac.description}</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* 旧格式配置约束（兼容展示） */}
          {record.constraints.length > 0 && (
            <div className="space-y-2">
              {(record.attributeConstraints ?? []).length > 0 && (
                <div className="text-[11px] text-[#999] font-medium pt-1">配置约束规则</div>
              )}

              {record.constraints.map(c => (
                <div key={c.id} className="border border-[#e5e9ef] rounded p-3 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={cn(
                      "inline-block px-2 py-0.5 rounded border text-[10px] font-medium",
                      CONSTRAINT_COLOR[c.type] ?? "bg-gray-50 text-gray-600 border-gray-200"
                    )}>
                      {c.type}
                    </span>
                    <span className="text-[#999] text-[11px]">特征项：</span>
                    <span className="font-medium text-[#333]">{c.featureItemName}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] bg-[#fafafa] rounded px-2 py-1.5">
                    <span className="text-[#1677ff] font-mono">{c.sourceItemName}</span>
                    <span className="text-[#aaa]">→</span>
                    <span className="text-[#1677ff] font-mono">{c.targetItemName}</span>
                  </div>
                  <p className="text-[#666] text-[11px]">{c.description}</p>
                </div>
              ))}
            </div>
          )}

          {record.constraints.length === 0 && (record.attributeConstraints ?? []).length === 0 && (
            <div className="text-center py-10 text-[#bbb] text-xs">暂无约束规则</div>
          )}

        </TabsContent>

        {/* 版本历史 */}
        <TabsContent value="version" className="flex-1 overflow-y-auto mt-0 p-4 space-y-2">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-[#555] font-medium">共 {record.versions.length} 个历史版本</span>
            {(record.status === "已发布") && (
              <Button
                size="sm"
                variant="outline"
                className="h-6 px-2.5 text-[11px] border-[#4a90d9] text-[#4a90d9]"
                onClick={onNewVersion}
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                创建新版本
              </Button>
            )}
          </div>
          {record.versions.slice().reverse().map(v => (
            <div key={v.version} className={cn(
              "border rounded p-3 text-xs",
              v.status === "生效" ? "border-[#4a90d9] bg-[#f0f7ff]" : "border-[#e5e9ef] bg-white"
            )}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#333]">{v.version}</span>
                  <span className={cn(
                    "inline-block px-1.5 py-0.5 rounded border text-[10px]",
                    STATUS_BADGE[v.status]
                  )}>
                    {v.status}
                  </span>
                </div>
                <span className="text-[#aaa]">{v.createdAt}</span>
              </div>
              <div className="text-[#666] mb-1">
                <span className="text-[#999]">创建人：</span>{v.createdBy}
              </div>
              <div className="text-[#555] bg-[#fafafa] rounded px-2 py-1.5 mt-1.5">
                {v.changeLog}
              </div>
            </div>
          ))}
        </TabsContent>

        {/* 审批记录 */}
        <TabsContent value="approval" className="flex-1 overflow-y-auto mt-0 p-4 space-y-3">
          {record.approvalRecords.length === 0 && (
            <div className="text-center py-10 text-[#bbb] text-xs">暂无审批记录</div>
          )}
          {record.approvalRecords.slice().reverse().map((ar, idx) => (
            <div key={idx} className="border border-[#e5e9ef] rounded p-3 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-[#333]">版本 {ar.version} 审批</span>
                <span className={cn("text-[11px] font-medium", {
                  "text-green-600": ar.result === "已通过",
                  "text-red-500": ar.result === "已驳回",
                  "text-orange-500": !ar.result,
                })}>
                  {ar.result ?? "审批中"}
                </span>
              </div>
              <div className="text-[#999]">提交人：{ar.submittedBy} · {ar.submittedAt}</div>
              <div className="space-y-1.5 pl-2 border-l-2 border-[#e5e9ef]">
                {ar.approvers.map(a => (
                  <div key={a.id} className="flex items-start gap-2">
                    {a.status === "已通过" && <CheckCircle2 className="h-3.5 w-3.5 text-green-500 mt-0.5 shrink-0" />}
                    {a.status === "已驳回" && <XCircle className="h-3.5 w-3.5 text-red-500 mt-0.5 shrink-0" />}
                    {a.status === "待审批" && <Clock className="h-3.5 w-3.5 text-orange-400 mt-0.5 shrink-0" />}
                    <div>
                      <span className="text-[#555]">{a.name}</span>
                      <span className="text-[#bbb] ml-1">（{a.role}）</span>
                      {a.comment && <p className="text-[#666] mt-0.5">{a.comment}</p>}
                      {a.approvedAt && <p className="text-[#bbb] text-[10px]">{a.approvedAt}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
