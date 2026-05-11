"use client"

import { useState } from "react"
import { CheckCircle2, Clock, XCircle, Circle, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"

// ── 类型 ─────────────────────────────────────────────────────────

export type ApprovalStatus = "approved" | "rejected" | "pending" | "processing" | "skipped"
export type FlowStatus = "草稿" | "审核中" | "已完成" | "已驳回"

export interface ApprovalNode {
  id: string
  nodeCode: string
  nodeName: string
  reviewLimit: string
  instructions: string[]
  approvers: ApproverItem[]
}

export interface ApproverItem {
  id: string
  name: string
  role: string
  status: ApprovalStatus
  approvedAt?: string
  comment?: string
  duration?: string
}

// ── 示例节点数据 ─────────────────────────────────────────────────

export const DEMO_APPROVAL_NODES: ApprovalNode[] = [
  {
    id: "n1",
    nodeCode: "节点1.1",
    nodeName: "研发工程师直属领导",
    reviewLimit: "4H",
    instructions: [
      '栏位【是否需要下达采购需求单】选择"是（在该流程下达采购需求生成PR）"生成此节点；',
      "确认采购需求是否存在且合理。",
    ],
    approvers: [
      {
        id: "a1",
        name: "李四",
        role: "研发工程师直属领导",
        status: "approved",
        approvedAt: "2026-04-08 10:35",
        comment: "物料需求确认，采购量合理，同意。",
        duration: "1h 23min",
      },
    ],
  },
  {
    id: "n2",
    nodeCode: "节点2.1",
    nodeName: "采购工程师审核",
    reviewLimit: "8H",
    instructions: [
      "核查供应商资质及报价合理性；",
      "确认交货周期与库存是否满足需求；",
      "组织线下评审：新物料测试标准、确定功能测试具体地点、【功能测试：负责人】、要求开始时间、预计完成时间等。",
    ],
    approvers: [
      {
        id: "a2",
        name: "王五",
        role: "采购工程师",
        status: "approved",
        approvedAt: "2026-04-08 14:20",
        comment: "已核查供应商资质，交货周期满足要求，同意推进。",
        duration: "3h 45min",
      },
    ],
  },
  {
    id: "n3",
    nodeCode: "节点3.1",
    nodeName: "质量部会签",
    reviewLimit: "24H",
    instructions: [
      "质量工程师对物料规格及认证状态进行评估；",
      "认证工程师确认PN认证等级及当前认证状态是否符合导入条件。",
    ],
    approvers: [
      { id: "a3", name: "赵六", role: "质量工程师", status: "processing", comment: "" },
      { id: "a4", name: "孙七", role: "认证工程师", status: "pending", comment: "" },
    ],
  },
  {
    id: "n4",
    nodeCode: "节点4.1",
    nodeName: "部门主管审批",
    reviewLimit: "8H",
    instructions: [
      "确认物料导入必要性及业务合规性；",
      "审核预算是否在授权范围内。",
    ],
    approvers: [
      { id: "a5", name: "周八", role: "部门主管", status: "pending" },
    ],
  },
]

// ── 辅助 ─────────────────────────────────────────────────────────

export function getCurrentNodeIndex(nodes: ApprovalNode[]) {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].approvers.some(a => a.status === "processing" || a.status === "pending")) {
      return i
    }
  }
  return nodes.length - 1
}

/** 根据节点列表推导整体流程状态 */
export function deriveFlowStatus(nodes: ApprovalNode[]): FlowStatus {
  const all = nodes.flatMap(n => n.approvers)
  if (all.every(a => a.status === "approved")) return "已完成"
  if (all.some(a => a.status === "rejected")) return "已驳回"
  if (all.some(a => a.status === "approved" || a.status === "processing")) return "审核中"
  return "草稿"
}

function StatusIcon({ status, size = 14 }: { status: ApprovalStatus; size?: number }) {
  const cls = `shrink-0`
  const s = { width: size, height: size }
  if (status === "approved")   return <CheckCircle2 style={s} className={`text-[#52c41a] ${cls}`} />
  if (status === "rejected")   return <XCircle      style={s} className={`text-[#ff4d4f] ${cls}`} />
  if (status === "processing") return <Clock        style={s} className={`text-[#1677ff] ${cls}`} />
  return                               <Circle      style={s} className={`text-[#d9d9d9] ${cls}`} />
}

function statusLabel(status: ApprovalStatus) {
  if (status === "approved")   return { text: "已通过",  cls: "bg-[#f6ffed] text-[#52c41a] border-[#b7eb8f]" }
  if (status === "rejected")   return { text: "已拒绝",  cls: "bg-[#fff2f0] text-[#ff4d4f] border-[#ffccc7]" }
  if (status === "processing") return { text: "审批中",  cls: "bg-[#e6f4ff] text-[#1677ff] border-[#91caff]" }
  if (status === "skipped")    return { text: "已跳过",  cls: "bg-[#fafafa] text-[#8c8c8c] border-[#d9d9d9]"  }
  return                              { text: "待审批",  cls: "bg-[#fafafa] text-[#bfbfbf] border-[#e8e8e8]"  }
}

// ── 审批操作面板（当前节点中 processing 的审批人使用） ──────────────

function ApproverActionPanel({
  approver,
  onApprove,
  onReject,
}: {
  approver: ApproverItem
  onApprove: (comment: string) => void
  onReject:  (comment: string) => void
}) {
  const [comment, setComment] = useState("")

  return (
    <div className="mt-2 space-y-2 border-t border-[#f0f0f0] pt-2">
      <div className="text-[11px] text-[#595959] font-medium">我的审批意见：</div>
      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        rows={2}
        placeholder="请输入审批意见（可选）..."
        className="w-full text-xs border border-[#d9d9d9] rounded px-2 py-1.5 resize-none outline-none focus:border-[#1677ff] text-[#262626]"
      />
      <div className="flex gap-2 justify-end">
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-3 text-xs border-[#ff4d4f] text-[#ff4d4f] hover:bg-[#fff1f0]"
          onClick={() => onReject(comment)}
        >
          驳回
        </Button>
        <Button
          size="sm"
          className="h-7 px-3 text-xs bg-[#52c41a] hover:bg-[#389e0d] text-white"
          onClick={() => onApprove(comment)}
        >
          审批通过
        </Button>
      </div>
    </div>
  )
}

// ── 当前节点卡片 ─────────────────────────────────────────────────

function CurrentNodeCard({
  node,
  onApproveApprover,
  onRejectApprover,
}: {
  node: ApprovalNode
  onApproveApprover: (approverId: string, comment: string) => void
  onRejectApprover:  (approverId: string, comment: string) => void
}) {
  return (
    <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
      {/* 节点标题 */}
      <div className="flex items-center gap-2 mb-3">
        <span className="text-sm font-bold text-[#d4a017]">
          {node.nodeCode}：{node.nodeName}（审核时限：{node.reviewLimit}）
        </span>
      </div>

      {/* 说明 */}
      {node.instructions.length > 0 && (
        <div className="mb-3 space-y-0.5">
          <div className="text-xs text-[#595959] font-medium">说明：</div>
          {node.instructions.map((item, i) => (
            <div key={i} className="text-xs text-[#595959] pl-2">
              {"①②③④⑤"[i]}{item}
            </div>
          ))}
        </div>
      )}

      {/* 当前节点审批人列表 */}
      <div className="space-y-3 mt-3">
        {node.approvers.map(approver => {
          const sl = statusLabel(approver.status)
          return (
            <div key={approver.id} className="border border-[#f0f0f0] rounded-md px-4 py-3 bg-[#fafafa]">
              <div className="flex items-center gap-2">
                <StatusIcon status={approver.status} size={15} />
                <span className="text-xs font-medium text-[#262626]">{approver.name}</span>
                <span className="text-[11px] text-[#8c8c8c]">{approver.role}</span>
                <span className={`ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium ${sl.cls}`}>
                  {sl.text}
                </span>
              </div>

              {/* 已有意见展示 */}
              {approver.comment && (
                <div className="mt-2 text-xs text-[#595959] bg-white border border-[#f0f0f0] rounded px-2 py-1.5">
                  {approver.comment}
                </div>
              )}

              {/* processing 状态显示操作面板 */}
              {approver.status === "processing" && (
                <ApproverActionPanel
                  approver={approver}
                  onApprove={comment => onApproveApprover(approver.id, comment)}
                  onReject={comment => onRejectApprover(approver.id, comment)}
                />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── 评审记录 ─────────────────────────────────────────────────────

function ReviewRecords({ nodes }: { nodes: ApprovalNode[] }) {
  const [collapsed, setCollapsed] = useState(false)

  const records: Array<{ nodeCode: string; nodeName: string; approver: ApproverItem }> = []
  nodes.forEach(node => {
    node.approvers.forEach(approver => {
      if (approver.status === "approved" || approver.status === "rejected") {
        records.push({ nodeCode: node.nodeCode, nodeName: node.nodeName, approver })
      }
    })
  })

  return (
    <div className="bg-white rounded-lg border border-[#e8e8e8] px-6 py-4">
      <div
        className="flex items-center justify-between cursor-pointer select-none"
        onClick={() => setCollapsed(v => !v)}
      >
        <div className="text-xs font-semibold text-[#595959]">
          评审记录
          <span className="ml-2 text-[#bfbfbf] font-normal">（共 {records.length} 条）</span>
        </div>
        {collapsed
          ? <ChevronDown className="w-3.5 h-3.5 text-[#8c8c8c]" />
          : <ChevronUp   className="w-3.5 h-3.5 text-[#8c8c8c]" />
        }
      </div>

      {!collapsed && (
        <div className="mt-3 border-t border-[#f0f0f0] pt-3">
          {records.length === 0 ? (
            <div className="text-xs text-[#bfbfbf] py-4 text-center">暂无评审记录</div>
          ) : (
            <div className="space-y-0">
              {records.map((rec, idx) => {
                const sl = statusLabel(rec.approver.status)
                return (
                  <div key={rec.approver.id} className="relative pl-8">
                    {idx < records.length - 1 && (
                      <div className="absolute left-[13px] top-8 bottom-0 w-[2px] bg-[#f0f0f0]" />
                    )}
                    <div className={`absolute left-[7px] top-2 w-[14px] h-[14px] rounded-full border-2 bg-white flex items-center justify-center ${rec.approver.status === "approved" ? "border-[#52c41a]" : "border-[#ff4d4f]"}`}>
                      <div className={`w-[6px] h-[6px] rounded-full ${rec.approver.status === "approved" ? "bg-[#52c41a]" : "bg-[#ff4d4f]"}`} />
                    </div>

                    <div className="pb-4">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-[11px] text-[#8c8c8c] bg-[#f5f5f5] px-1.5 py-0.5 rounded">
                          {rec.nodeCode}
                        </span>
                        <span className="text-xs font-medium text-[#262626]">{rec.approver.name}</span>
                        <span className="text-[11px] text-[#8c8c8c]">{rec.approver.role}</span>
                        <span className={`ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium ${sl.cls}`}>
                          <StatusIcon status={rec.approver.status} size={11} />
                          {sl.text}
                        </span>
                      </div>

                      <div className="bg-[#fafafa] border border-[#f0f0f0] rounded px-3 py-2 text-xs text-[#595959] min-h-[32px]">
                        {rec.approver.comment || <span className="text-[#bfbfbf]">无审批意见</span>}
                      </div>

                      {rec.approver.approvedAt && (
                        <div className="flex items-center gap-3 mt-1.5 text-[11px] text-[#8c8c8c]">
                          <span>{rec.approver.approvedAt}</span>
                          {rec.approver.duration && <span>用时 {rec.approver.duration}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── 主组件 ───────────────────────────────────────────────────────

export function FlowApprovalSection({
  nodes,
  onNodesChange,
}: {
  nodes: ApprovalNode[]
  onNodesChange?: (nodes: ApprovalNode[]) => void
}) {
  const currentIdx = getCurrentNodeIndex(nodes)
  const currentNode = nodes[currentIdx]

  const updateApprover = (
    approverId: string,
    status: "approved" | "rejected",
    comment: string
  ) => {
    const now = new Date()
    const approvedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

    const updated = nodes.map((node, nIdx) => ({
      ...node,
      approvers: node.approvers.map(a => {
        if (a.id !== approverId) return a
        return { ...a, status, comment, approvedAt }
      }),
    }))

    const updatedCurrent = updated[currentIdx]
    const allApproved = updatedCurrent.approvers.every(a => a.status === "approved" || a.status === "skipped")

    let final = updated

    if (allApproved) {
      // 当前节点全部通过 → 推进下一节点第一个 pending 改为 processing
      if (currentIdx + 1 < updated.length) {
        final = updated.map((node, nIdx) => {
          if (nIdx !== currentIdx + 1) return node
          let promoted = false
          return {
            ...node,
            approvers: node.approvers.map(a => {
              if (!promoted && a.status === "pending") {
                promoted = true
                return { ...a, status: "processing" as ApprovalStatus }
              }
              return a
            }),
          }
        })
      }
    } else {
      // 当前节点还有未审批的人（会签场景）→ 将同节点内下一个 pending 改为 processing
      final = updated.map((node, nIdx) => {
        if (nIdx !== currentIdx) return node
        let promoted = false
        return {
          ...node,
          approvers: node.approvers.map(a => {
            if (!promoted && a.status === "pending") {
              promoted = true
              return { ...a, status: "processing" as ApprovalStatus }
            }
            return a
          }),
        }
      })
    }

    onNodesChange?.(final)
  }

  return (
    <div className="space-y-3">
      {currentNode && (
        <CurrentNodeCard
          node={currentNode}
          onApproveApprover={(id, comment) => updateApprover(id, "approved", comment)}
          onRejectApprover={(id, comment) => updateApprover(id, "rejected", comment)}
        />
      )}
      <ReviewRecords nodes={nodes} />
    </div>
  )
}

// ── 标题栏节点标签 ─────────────────────────────────────���──────────

export function CurrentNodeBadge({ nodeName }: { nodeName: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-[#fff7e6] text-[#d4a017] border border-[#ffe58f] ml-2">
      <Clock className="w-3 h-3" />
      {nodeName}
    </span>
  )
}
