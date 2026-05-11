"use client"

import { useState } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { 
  type ChangeRequest, 
  type ChangeType,
  statusMap, 
  priorityMap, 
  typeMap, 
  categoryMap,
  changeFlowMap 
} from "@/lib/change-types"
import { cn } from "@/lib/utils"
import { Eye, Edit, ArrowRightLeft, TableProperties } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { EcrDetailTableDialog } from "./ecr-detail-table-dialog"

// 按字节长度截断文本（中文UTF-8编码约3字节，英文1字节）
const truncateByBytes = (text: string | undefined | null, maxBytes = 10): string => {
  if (!text) return '-'
  
  let byteCount = 0
  let charIndex = 0
  
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i)
    // UTF-8字节估算：ASCII字符1字节，中文等多字节字符约3字节
    const charBytes = char < 128 ? 1 : 3
    
    if (byteCount + charBytes > maxBytes) {
      return charIndex > 0 ? text.substring(0, charIndex) + '...' : '-'
    }
    
    byteCount += charBytes
    charIndex++
  }
  
  return text
}

type ApprovalAction = 'submit' | 'approve' | 'reject' | 'return' | 'implement' | 'close'

interface ChangeDataTableProps {
  data: ChangeRequest[]
  searchQuery?: string
  filterType?: ChangeType | 'all'
  selectedIds?: string[]
  onSelectChange?: (count: number, ids: string[]) => void
  onViewDetail?: (item: ChangeRequest) => void
  onEdit?: (item: ChangeRequest) => void
  onConvert?: (item: ChangeRequest, targetType: ChangeType) => void
  onApproval?: (item: ChangeRequest, action: ApprovalAction) => void
}

export function ChangeDataTable({ 
  data, 
  searchQuery = "",
  filterType = 'all',
  selectedIds = [],
  onSelectChange,
  onViewDetail,
  onEdit,
  onConvert,
  onApproval
}: ChangeDataTableProps) {
  const selectedSet = new Set(selectedIds)
  const selectAll = data.length > 0 && data.every(item => selectedSet.has(item.id))

  const [detailTableOpen, setDetailTableOpen] = useState(false)
  const [detailTableItem, setDetailTableItem] = useState<ChangeRequest | null>(null)

  // 数据直接使用传入的data(已经在父组件过滤)
  const filteredData = data

  const handleSelectAll = () => {
    if (selectAll) {
      onSelectChange?.(0, [])
    } else {
      const newSelectedIds = filteredData.map((item) => item.id)
      onSelectChange?.(newSelectedIds.length, newSelectedIds)
    }
  }

  const handleSelectRow = (id: string) => {
    const newSelectedIds = selectedSet.has(id)
      ? selectedIds.filter(i => i !== id)
      : [...selectedIds, id]
    onSelectChange?.(newSelectedIds.length, newSelectedIds)
  }

  // 判断可用的审批操作
  const getAvailableActions = (item: ChangeRequest): ApprovalAction[] => {
    const actions: ApprovalAction[] = []
    
    switch (item.status) {
      case 'draft':
      case 'pending':
        actions.push('submit')
        break
      case 'reviewing':
        actions.push('approve', 'reject', 'return')
        break
      case 'approved':
        actions.push('implement', 'close')
        break
      case 'implemented':
        actions.push('close')
        break
    }
    
    return actions
  }

  // 根据变更类型动态调整列定义
  const isECN = filterType === 'ECN'
  const isECR = !isECN && (filterType === 'ECR' || (filterType === 'all' && data.some(d => d.changeType === 'ECR')))

  // ECN专属状态徽章颜色
  const ecnFlowStatusColor: Record<string, { text: string; bg: string }> = {
    '未发起': { text: '#fa8c16', bg: '#fff7e6' },
    '进行中': { text: '#1677ff', bg: '#e6f4ff' },
    '已结束': { text: '#52c41a', bg: '#f6ffed' },
  }
  
  const columns = isECN ? [
    // image1 左段
    { key: "flowStatus",           label: "流程状态",                  width: 100 },
    { key: "flowCode",             label: "流程编号",                  width: 150 },
    { key: "currentNodeName",      label: "当前节点名称",              width: 120 },
    { key: "finalNodeInfo",        label: "终审节点信息",              width: 160 },
    { key: "currentNodeHandler",   label: "当前节点处理人",            width: 120 },
    { key: "title",                label: "流程标题",                  width: 200 },
    { key: "changeSchemeEngineer", label: "变更方案_研发工程师",       width: 140 },
    { key: "projectManagerOwner",  label: "归属项目经理",              width: 110 },
    { key: "employeeId",           label: "申请人工号",                width: 100 },
    { key: "createDate",           label: "申请日期",                  width: 100 },
    { key: "archiveDate",          label: "归档日期",                  width: 100 },
    // image2 中左段
    { key: "applicantPosition",    label: "申请人岗位名称",            width: 130 },
    { key: "company",              label: "所属公司",                  width: 160 },
    { key: "applicantDept",        label: "申请人部门名称",            width: 130 },
    { key: "linkedECRNo",          label: "对应工程变更ECR编号",       width: 160 },
    { key: "plmCode",              label: "PLM编码",                   width: 130 },
    { key: "ecrChangeType",        label: "变更类型(ecr类型)",         width: 200 },
    { key: "changeDegree",         label: "程度",                      width: 80  },
    { key: "changeImpact",         label: "影响",                      width: 120 },
    { key: "groupRdSample",        label: "集团研发样机",              width: 110 },
    { key: "ecnProductLine",       label: "ECN评估预分配产品线",       width: 150 },
    { key: "changeMethod",         label: "变更方式",                  width: 120 },
    // image3 中右段
    { key: "demandType",           label: "需求类型",                  width: 100 },
    { key: "impactCategory",       label: "影响分类",                  width: 100 },
    { key: "affectsDebugProgress", label: "受影响模块是否影响调试进度", width: 170 },
    { key: "debugProgressNote",    label: "调试进度影响说明",          width: 130 },
    { key: "needsAfterSalesRework", label: "受影响模块是否需售后返工", width: 170 },
    { key: "materialReturnNote",   label: "领退料说明",                width: 110 },
    { key: "processCoastImpact",   label: "制造工艺成本影响",          width: 130 },
    { key: "processCoastNote",     label: "工艺成本说明",              width: 110 },
    { key: "executabilityNote",    label: "可执行性说明",              width: 110 },
    { key: "standardWorkHours",    label: "单台标准工时",              width: 110 },
    // image4 右段
    { key: "changeExecuteLocation", label: "变更执行地点",             width: 120 },
    { key: "executeLocationNote",   label: "执行地点补充说明",         width: 130 },
    { key: "reduceMaterialDisposal", label: "减少物料处置方式",        width: 130 },
    { key: "reduceMaterialPoNo",   label: "减少物料采购需求单号",      width: 160 },
    { key: "addMaterialDisposal",  label: "新增物料处置方式",          width: 130 },
    { key: "addMaterialDisposalNote", label: "新增物料处置_补充说明",  width: 150 },
    { key: "reformDisposal",       label: "改制处置方式",              width: 120 },
    { key: "reformDisposalNote",   label: "改制处置方式_补充说明",     width: 150 },
    { key: "flowSupportFiles",     label: "流程支持文件",              width: 160 },
  ] : isECR ? [
    { key: "changeNo", label: "流水号", width: "w-[100px]", sticky: true, left: "10" },
    { key: "title", label: "流程标题", width: "w-[100px]", sticky: true, left: "110" },
    { key: "requestor", label: "申请人", width: "w-[100px]" },
    { key: "createDate", label: "申请日期", width: "w-[100px]" },
    { key: "employeeId", label: "申请人工号", width: "w-[100px]" },
    { key: "position", label: "申请人岗位", width: "w-[100px]" },
    { key: "company", label: "所属公司", width: "w-[100px]" },
    { key: "department", label: "所属部门", width: "w-[100px]" },
    { key: "businessOrg", label: "业务所属组织", width: "w-[100px]" },
    { key: "ecrType", label: "变更需求(ECR)类型", width: "w-[100px]" },
    { key: "reasonLevel1", label: "变更需求的原因-一级分类", width: "w-[100px]" },
    { key: "reasonLevel2", label: "变更需求的原因-二级分类", width: "w-[100px]" },
    { key: "reasonDescription", label: "变更需求的原因-原因描述", width: "w-[100px]" },
    { key: "reasonSupplementary", label: "变更需求的原因补充说明", width: "w-[100px]" },
    { key: "affectedEquipment", label: "变更影响设备类别", width: "w-[100px]" },
    { key: "productLine", label: "变更所涉及的产品线(预估)", width: "w-[100px]" },
    { key: "changeLocation", label: "变更发生地", width: "w-[100px]" },
  ] : [
    { key: "changeNo", label: "变更单号", width: "w-32" },
    { key: "changeType", label: "类型", width: "w-16" },
    { key: "title", label: "变更标题", width: "w-48" },
    { key: "category", label: "分类", width: "w-20" },
    { key: "priority", label: "优先级", width: "w-16" },
    { key: "status", label: "状态", width: "w-20" },
    { key: "requestor", label: "申请人", width: "w-16" },
    { key: "department", label: "部门", width: "w-16" },
    { key: "createDate", label: "创建日期", width: "w-24" },
    { key: "currentStep", label: "当前节点", width: "w-20" },
    { key: "progress", label: "进度", width: "w-20" },
  ]

  return (
    <div className="flex-1 overflow-auto bg-white">
      <table className="w-full text-xs border-collapse">
        <thead className="bg-gradient-to-b from-[#fafbfc] to-[#f5f7fa] sticky top-0 z-10 shadow-sm">
          <tr className="border-b-2 border-[#d9e2ef]">
            <th className="w-10 px-3 py-3 text-left bg-inherit">
              <Checkbox
                checked={selectAll}
                onCheckedChange={handleSelectAll}
                className="h-4 w-4"
              />
            </th>
            {isECN ? (
              (columns as { key: string; label: string; width: number }[]).map((col) => (
                <th
                  key={col.key}
                  style={{ minWidth: col.width, width: col.width }}
                  className="px-3 py-3 text-left font-semibold text-[#262626] text-[11px] tracking-wide bg-inherit whitespace-nowrap"
                >
                  {col.label}
                </th>
              ))
            ) : (
              (columns as { key: string; label: string; width: string; sticky?: boolean }[]).map((col, idx) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-3 py-3 text-left font-semibold text-[#262626] text-[11px] tracking-wide bg-inherit",
                    col.width,
                    col.sticky && "sticky z-20 shadow-[2px_0_8px_rgba(0,0,0,0.08)]",
                    col.sticky && idx === 0 && "left-[40px]",
                    col.sticky && idx === 1 && isECR && "left-[140px]"
                  )}
                >
                  {col.label}
                </th>
              ))
            )}
            <th className="px-3 py-3 text-center font-semibold text-[#262626] text-[11px] tracking-wide bg-inherit whitespace-nowrap" style={{ minWidth: 100 }}>
              操作
            </th>
          </tr>
        </thead>
        <tbody>
          {filteredData.map((item, index) => {
            const status = statusMap[item.status]
            const priority = priorityMap[item.priority]
            const type = typeMap[item.changeType]
            const category = categoryMap[item.category]
            const canConvert = changeFlowMap[item.changeType]?.canConvertTo.length > 0 && 
              !['closed', 'rejected'].includes(item.status)
            const availableActions = getAvailableActions(item)

            return (
              <tr
                key={item.id}
                className={cn(
                  "border-b border-[#e8edf3] hover:bg-[#f7fbff] transition-all duration-200 group",
                  index % 2 === 0 ? "bg-white" : "bg-[#fafbfc]",
                  selectedSet.has(item.id) && "bg-[#e6f4ff] hover:bg-[#d6ecff]"
                )}
              >
                <td className="px-3 py-2.5 bg-inherit">
                  <Checkbox
                    checked={selectedSet.has(item.id)}
                    onCheckedChange={() => handleSelectRow(item.id)}
                    className="h-4 w-4"
                  />
                </td>
                {isECN ? (
                  <>
                    {/* 流程状态 */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {(() => {
                        const s = item.flowStatus || (item.status === 'draft' || item.status === 'pending' ? '未发起' : item.status === 'closed' ? '已结束' : '进行中')
                        const c = ecnFlowStatusColor[s] || { text: '#595959', bg: 'transparent' }
                        return (
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium" style={{ color: c.text, backgroundColor: c.bg }}>
                            {s}
                          </span>
                        )
                      })()}
                    </td>
                    {/* 流程编号 */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="text-[#1677ff] cursor-pointer hover:underline font-medium" onClick={() => onViewDetail?.(item)}>
                        {item.flowCode || item.changeNo}
                      </span>
                    </td>
                    {/* 当前节点名称 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.currentNodeName || item.currentStep || '-'}</td>
                    {/* 终审节点信息 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[160px]">
                      <span className="block truncate" title={item.finalNodeInfo || '-'}>{truncateByBytes(item.finalNodeInfo, 20) || '-'}</span>
                    </td>
                    {/* 当前节点处理人 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.currentNodeHandler || item.reviewer || '-'}</td>
                    {/* 流程标题 */}
                    <td className="px-3 py-2.5 text-[#262626] font-medium cursor-pointer hover:text-[#1677ff]" onClick={() => onViewDetail?.(item)}>
                      <span title={item.title}>{truncateByBytes(item.title, 30)}</span>
                    </td>
                    {/* 变更方案_研发工程师 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.changeSchemeEngineer || '-'}</td>
                    {/* 归属项目经理 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.projectManagerOwner || item.projectManager || '-'}</td>
                    {/* 申请人工号 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.employeeId || '-'}</td>
                    {/* 申请日期 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.createDate || '-'}</td>
                    {/* 归档日期 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.archiveDate || '-'}</td>
                    {/* 申请人岗位名称 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.applicantPosition || item.position || '-'}</td>
                    {/* 所属公司 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[160px]">
                      <span className="block truncate" title={item.company || '-'}>{truncateByBytes(item.company, 20) || '-'}</span>
                    </td>
                    {/* 申请人部门名称 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.applicantDept || item.department || '-'}</td>
                    {/* 对应工程变更ECR编号 */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {item.linkedECRNo || item.linkedECR
                        ? <span className="text-[#1677ff]">{item.linkedECRNo || item.linkedECR}</span>
                        : '-'}
                    </td>
                    {/* PLM编码 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.plmCode || item.bomMaterialCode || '-'}</td>
                    {/* 变更类型(ecr类型) */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[200px]">
                      <span className="block truncate" title={item.ecrChangeType || item.ecrType || '-'}>{truncateByBytes(item.ecrChangeType || item.ecrType, 25) || '-'}</span>
                    </td>
                    {/* 程度 */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {item.changeDegree ? (
                        <span className={cn("px-1.5 py-0.5 rounded text-[10px]",
                          item.changeDegree === '紧急' ? 'bg-[#fff1f0] text-[#f5222d]' :
                          item.changeDegree === '特急' ? 'bg-[#fff0f6] text-[#c41d7f]' :
                          'bg-[#f6f6f6] text-[#595959]')}>
                          {item.changeDegree}
                        </span>
                      ) : '-'}
                    </td>
                    {/* 影响 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.changeImpact || '-'}</td>
                    {/* 集团研发样机 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.groupRdSample || '-'}</td>
                    {/* ECN评估预分配产品线 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.ecnProductLine || '-'}</td>
                    {/* 变更方式 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.changeMethod || '-'}</td>
                    {/* 需求类型 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.demandType || '-'}</td>
                    {/* 影响分类 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.impactCategory || '-'}</td>
                    {/* 受影响模块是否影响调试进度 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.affectsDebugProgress || '-'}</td>
                    {/* 调试进度影响说明 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[130px]">
                      <span className="block truncate" title={item.debugProgressNote || '-'}>{truncateByBytes(item.debugProgressNote, 15) || '-'}</span>
                    </td>
                    {/* 受影响模块是否需售后返工 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.needsAfterSalesRework || '-'}</td>
                    {/* 领退料说明 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[110px]">
                      <span className="block truncate" title={item.materialReturnNote || '-'}>{truncateByBytes(item.materialReturnNote, 12) || '-'}</span>
                    </td>
                    {/* 制造工艺成本影响 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.processCoastImpact || '-'}</td>
                    {/* 工艺成本说明 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[110px]">
                      <span className="block truncate" title={item.processCoastNote || '-'}>{truncateByBytes(item.processCoastNote, 12) || '-'}</span>
                    </td>
                    {/* 可执行性说明 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[110px]">
                      <span className="block truncate" title={item.executabilityNote || '-'}>{truncateByBytes(item.executabilityNote, 12) || '-'}</span>
                    </td>
                    {/* 单台标准工时 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.standardWorkHours || '-'}</td>
                    {/* 变更执行地点 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.changeExecuteLocation || '-'}</td>
                    {/* 执行地点补充说明 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[130px]">
                      <span className="block truncate" title={item.executeLocationNote || '-'}>{truncateByBytes(item.executeLocationNote, 15) || '-'}</span>
                    </td>
                    {/* 减少物料处置方式 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.reduceMaterialDisposal || '-'}</td>
                    {/* 减少物料采购需求单号 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.reduceMaterialPoNo || '-'}</td>
                    {/* 新增物料处置方式 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.addMaterialDisposal || '-'}</td>
                    {/* 新增物料处置_补充说明 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[150px]">
                      <span className="block truncate" title={item.addMaterialDisposalNote || '-'}>{truncateByBytes(item.addMaterialDisposalNote, 18) || '-'}</span>
                    </td>
                    {/* 改制处置方式 */}
                    <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{item.reformDisposal || '-'}</td>
                    {/* 改制处置方式_补充说明 */}
                    <td className="px-3 py-2.5 text-[#595959] max-w-[150px]">
                      <span className="block truncate" title={item.reformDisposalNote || '-'}>{truncateByBytes(item.reformDisposalNote, 18) || '-'}</span>
                    </td>
                    {/* 流程支持文件 */}
                    <td className="px-3 py-2.5 max-w-[160px]">
                      {(item.flowSupportFiles || item.attachments || []).length > 0 ? (
                        <div className="flex flex-col gap-0.5">
                          {(item.flowSupportFiles || item.attachments || []).slice(0, 2).map((f, fi) => (
                            <span key={fi} className="text-[#1677ff] text-[11px] truncate cursor-pointer hover:underline block" title={f.name}>{f.name}</span>
                          ))}
                          {(item.flowSupportFiles || item.attachments || []).length > 2 && (
                            <span className="text-[#999] text-[10px]">+{(item.flowSupportFiles || item.attachments || []).length - 2} 个文件</span>
                          )}
                        </div>
                      ) : '-'}
                    </td>
                  </>
                ) : isECR ? (
                  <>
                    <td className="px-3 py-2.5 sticky left-[40px] z-10 bg-inherit shadow-[2px_0_8px_rgba(0,0,0,0.06)]">
                      <span 
                        className="text-[#1677ff] font-medium cursor-pointer hover:text-[#0958d9] hover:underline whitespace-nowrap transition-colors"
                        onClick={() => onViewDetail?.(item)}
                      >
                        {item.changeNo}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#262626] sticky left-[140px] z-10 bg-inherit shadow-[2px_0_8px_rgba(0,0,0,0.06)]">
                      <span 
                        className="cursor-pointer hover:text-[#1677ff] block font-medium transition-colors"
                        onClick={() => onViewDetail?.(item)}
                        title={item.title}
                      >
                        {truncateByBytes(item.title, 30)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.requestor}>{truncateByBytes(item.requestor, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.createDate}>{truncateByBytes(item.createDate, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.employeeId || '-'}>{truncateByBytes(item.employeeId, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.position || '-'}>{truncateByBytes(item.position, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]">
                      <span className="block" title={item.company || '-'}>{truncateByBytes(item.company, 30)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.department}>{truncateByBytes(item.department, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]">
                      <span className="block" title={item.businessOrg || '-'}>{truncateByBytes(item.businessOrg, 30)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]">
                      <span className="block" title={item.ecrType || '-'}>{truncateByBytes(item.ecrType, 30)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.reasonLevel1 || '-'}>{truncateByBytes(item.reasonLevel1, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.reasonLevel2 || '-'}>{truncateByBytes(item.reasonLevel2, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]">
                      <span className="block" title={item.reasonDescription || '-'}>{truncateByBytes(item.reasonDescription, 30)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]">
                      <span className="block" title={item.reasonSupplementary || '-'}>{truncateByBytes(item.reasonSupplementary, 30)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.affectedEquipment || '-'}>{truncateByBytes(item.affectedEquipment, 30)}</span></td>
                    <td className="px-3 py-2.5 text-[#595959]">
                      <span className="block" title={item.productLine || '-'}>{truncateByBytes(item.productLine, 30)}</span>
                    </td>
                    <td className="px-3 py-2.5 text-[#595959]"><span className="block" title={item.changeLocation || '-'}>{truncateByBytes(item.changeLocation, 30)}</span></td>
                  </>
                ) : (
                  <>
                    <td className="px-2 py-2">
                      <span 
                        className="text-[#4a90d9] cursor-pointer hover:underline"
                        onClick={() => onViewDetail?.(item)}
                      >
                        {item.changeNo}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <span 
                        className="px-1.5 py-0.5 rounded text-[10px] font-medium"
                        style={{ color: type.color, backgroundColor: `${type.color}15` }}
                      >
                        {type.label}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-[#333]">
                      <span 
                        className="cursor-pointer hover:text-[#4a90d9]"
                        onClick={() => onViewDetail?.(item)}
                      >
                        {item.title}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-[#666]">{category}</td>
                    <td className="px-2 py-2">
                      <span 
                        className="px-1.5 py-0.5 rounded text-[10px]"
                        style={{ color: priority.color, backgroundColor: priority.bgColor }}
                      >
                        {priority.label}
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <span 
                        className="px-1.5 py-0.5 rounded text-[10px]"
                        style={{ color: status.color, backgroundColor: status.bgColor }}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-[#666]">{item.requestor}</td>
                    <td className="px-2 py-2 text-[#666]">{item.department}</td>
                    <td className="px-2 py-2 text-[#666]">{item.createDate}</td>
                    <td className="px-2 py-2 text-[#666]">{item.currentStep}</td>
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-1">
                        <div className="w-12 h-1.5 bg-[#e5e9ef] rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all"
                            style={{ 
                              width: `${item.progress}%`,
                              backgroundColor: item.progress === 100 ? '#52c41a' : '#4a90d9'
                            }}
                          />
                        </div>
                        <span className="text-[10px] text-[#666]">{item.progress}%</span>
                      </div>
                    </td>
                  </>
                )}
                <td className="px-3 py-2.5 bg-inherit">
                  <div className="flex items-center justify-center gap-1.5">
                    {isECN ? (
                      <>
                        <button
                          className="flex items-center gap-0.5 px-2 py-1 text-[11px] text-[#1677ff] hover:bg-[#e6f4ff] rounded transition-colors"
                          title="查看"
                          onClick={() => onViewDetail?.(item)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>查看</span>
                        </button>
                        <button
                          className="flex items-center gap-0.5 px-2 py-1 text-[11px] text-[#52c41a] hover:bg-[#f6ffed] rounded transition-colors"
                          title="抄送"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          <span>抄送</span>
                        </button>
                      </>
                    ) : (
                      <>
                        {isECR && (
                          <button
                            className="p-1.5 text-[#722ed1] hover:bg-[#f9f0ff] rounded-md transition-all hover:scale-110"
                            title="查看附表"
                            onClick={() => { setDetailTableItem(item); setDetailTableOpen(true) }}
                          >
                            <TableProperties className="h-4 w-4" />
                          </button>
                        )}
                        <button 
                          className="p-1.5 text-[#1677ff] hover:bg-[#e6f4ff] rounded-md transition-all hover:scale-110"
                          title="查看"
                          onClick={() => onViewDetail?.(item)}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button 
                          className="p-1.5 text-[#1677ff] hover:bg-[#e6f4ff] rounded-md transition-all hover:scale-110"
                          title="编辑"
                          onClick={() => onEdit?.(item)}
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        {canConvert && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button 
                                className="p-1.5 text-[#52c41a] hover:bg-[#f6ffed] rounded-md transition-all hover:scale-110"
                                title="转换"
                              >
                                <ArrowRightLeft className="h-4 w-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="text-xs min-w-[140px]">
                              {changeFlowMap[item.changeType].canConvertTo.map((targetType) => (
                                <DropdownMenuItem 
                                  key={targetType}
                                  onClick={() => onConvert?.(item, targetType)}
                                  className="cursor-pointer"
                                >
                                  <span 
                                    className="w-2 h-2 rounded-full mr-2" 
                                    style={{ backgroundColor: typeMap[targetType].color }} 
                                  />
                                  转换为 {typeMap[targetType].label}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      
      {filteredData.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-[#999]">
          <GitBranch className="h-12 w-12 mb-3 opacity-30" />
          <span className="text-sm">暂无变更单数据</span>
          <span className="text-xs mt-1">点击&#65279;新增」按钮创建变更单</span>
        </div>
      )}

      <EcrDetailTableDialog
        open={detailTableOpen}
        onOpenChange={setDetailTableOpen}
        item={detailTableItem}
      />
    </div>
  )
}
