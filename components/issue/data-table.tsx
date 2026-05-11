"use client"

import { useState } from "react"
import { Eye, GitBranch } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  type Issue,
  issueStatusMap,
  issueSourceMap,
  issueMajorCategoryMap,
  issueMinorCategoryMap,
} from "@/lib/issue-types"

interface IssueDataTableProps {
  data: Issue[]
  selectedIds: string[]
  onSelectChange: (ids: string[]) => void
  onViewDetail: (issue: Issue) => void
  onConvertToECR: (issue: Issue) => void
  onAnalyze: (issue: Issue) => void
}

export function IssueDataTable({
  data,
  selectedIds,
  onSelectChange,
  onViewDetail,
  onConvertToECR,
  onAnalyze,
}: IssueDataTableProps) {
  const selectedSet = new Set(selectedIds)
  const selectAll = data.length > 0 && data.every(item => selectedSet.has(item.id))

  const handleSelectAll = () => {
    onSelectChange(selectAll ? [] : data.map(item => item.id))
  }

  const handleSelectRow = (id: string) => {
    if (selectedSet.has(id)) {
      onSelectChange(selectedIds.filter(i => i !== id))
    } else {
      onSelectChange([...selectedIds, id])
    }
  }

  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full text-xs border-collapse">
        <thead className="bg-[#fafafa] sticky top-0 z-10">
          <tr className="border-b-2 border-[#e8e8e8]">
            <th className="p-2 w-8 text-center border-r border-[#e8e8e8]">
              <Checkbox checked={selectAll} onCheckedChange={handleSelectAll} />
            </th>
            <th className="p-2 w-10 text-center text-[#666] font-medium border-r border-[#e8e8e8]">序号</th>
            {/* 核心标识列 */}
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] min-w-[140px]">整改单号</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] min-w-[120px]">ECR单号</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-20">ECR负责人</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-24">问题状态</th>
            {/* 来源信息 */}
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] min-w-[130px]">来源单号</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-20">问题来源</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-16">发起人</th>
            {/* 项目/机台信息 */}
            <th className="p-2 text-left text-[#666] font-medium border-r border-[#e8e8e8] min-w-[110px]">项目基地</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-24">项目号</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-24">机台编码</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-14">机台数量</th>
            {/* 分类 */}
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-20">问题大类</th>
            <th className="p-2 text-center text-[#666] font-medium border-r border-[#e8e8e8] w-20">问题小类</th>
            <th className="p-2 text-center text-[#666] font-medium w-16">操作</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item, index) => {
            const statusInfo = issueStatusMap[item.status]
            const isSelected = selectedSet.has(item.id)

            return (
              <tr
                key={item.id}
                className={cn(
                  "border-b border-[#e8e8e8] hover:bg-[#e6f4ff] cursor-pointer transition-colors",
                  index % 2 === 1 && "bg-[#fafafa]/60",
                  isSelected && "bg-[#e6f7ff]"
                )}
                onClick={() => onViewDetail(item)}
              >
                <td className="p-2 text-center border-r border-[#e8e8e8]" onClick={e => e.stopPropagation()}>
                  <Checkbox checked={isSelected} onCheckedChange={() => handleSelectRow(item.id)} />
                </td>
                <td className="p-2 text-center text-[#8c8c8c] border-r border-[#e8e8e8]">{index + 1}</td>

                {/* 整改单号 */}
                <td className="p-2 border-r border-[#e8e8e8]">
                  <span className="text-[#1890ff] font-medium text-[11px]">{item.issueNo}</span>
                </td>

                {/* ECR单号（自动填写） */}
                <td className="p-2 text-center border-r border-[#e8e8e8]">
                  {item.ecrNo
                    ? <span className="px-1.5 py-0.5 rounded text-[10px] text-[#1890ff] bg-[#e6f7ff]">{item.ecrNo}</span>
                    : <span className="text-[#d9d9d9]">-</span>
                  }
                </td>

                {/* ECR当前负责人（自动填写） */}
                <td className="p-2 text-center border-r border-[#e8e8e8] text-[#595959]">
                  {item.ecrResponsible || <span className="text-[#d9d9d9]">-</span>}
                </td>

                {/* 问题状态 */}
                <td className="p-2 text-center border-r border-[#e8e8e8]">
                  <span
                    className="px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap"
                    style={{ color: statusInfo.color, backgroundColor: statusInfo.bgColor }}
                  >
                    {statusInfo.label}
                  </span>
                </td>

                {/* 来源单号 */}
                <td className="p-2 text-center border-r border-[#e8e8e8] text-[#595959] text-[11px]">
                  {item.sourceOrderNo || <span className="text-[#d9d9d9]">-</span>}
                </td>

                {/* 问题来源 */}
                <td className="p-2 text-center border-r border-[#e8e8e8]">
                  <span className="text-[11px]" style={{ color: issueSourceMap[item.source]?.color }}>
                    {issueSourceMap[item.source]?.label ?? item.source}
                  </span>
                </td>

                {/* 发起人 */}
                <td className="p-2 text-center border-r border-[#e8e8e8] text-[#595959]">
                  {item.initiator || item.reporter || '-'}
                </td>

                {/* 项目基地 */}
                <td className="p-2 border-r border-[#e8e8e8] text-[#262626] text-[11px]">
                  <span className="truncate block" title={item.projectBase}>{item.projectBase || item.customerBase || '-'}</span>
                </td>

                {/* 项目号 */}
                <td className="p-2 text-center border-r border-[#e8e8e8]">
                  {item.projectNo
                    ? <span className="text-[11px] text-[#1890ff] font-medium">{item.projectNo}</span>
                    : <span className="text-[#d9d9d9]">-</span>
                  }
                </td>

                {/* 机台编码 */}
                <td className="p-2 text-center border-r border-[#e8e8e8] text-[#595959] text-[11px]">
                  {item.machineCode || item.equipmentCode || <span className="text-[#d9d9d9]">-</span>}
                </td>

                {/* 机台数量 */}
                <td className="p-2 text-center border-r border-[#e8e8e8] text-[#595959]">
                  {item.machineCount != null ? item.machineCount : <span className="text-[#d9d9d9]">-</span>}
                </td>

                {/* 问题大类 */}
                <td className="p-2 text-center border-r border-[#e8e8e8]">
                  {item.majorCategory
                    ? <span className="text-[10px] text-[#595959]">{issueMajorCategoryMap[item.majorCategory]}</span>
                    : <span className="text-[#d9d9d9]">-</span>
                  }
                </td>

                {/* 问题小类 */}
                <td className="p-2 text-center border-r border-[#e8e8e8]">
                  {item.minorCategory
                    ? <span className="text-[10px] text-[#595959]">{issueMinorCategoryMap[item.minorCategory]}</span>
                    : <span className="text-[#d9d9d9]">-</span>
                  }
                </td>

                {/* 操作 */}
                <td className="p-2 text-center" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-center gap-0.5">
                    <Button
                      variant="link"
                      size="sm"
                      className="h-6 px-1 text-xs text-[#1890ff] hover:text-[#096dd9]"
                      onClick={() => onViewDetail(item)}
                    >
                      <Eye className="h-3 w-3" />
                    </Button>
                    {(item.status === 'no_ecr' || item.status === 'ecr_creating') && (
                      <Button
                        variant="link"
                        size="sm"
                        className="h-6 px-1 text-xs text-[#fa8c16] hover:text-[#d46b08]"
                        onClick={() => onConvertToECR(item)}
                        title="转ECR"
                      >
                        <GitBranch className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>

      {data.length === 0 && (
        <div className="flex items-center justify-center h-40 text-sm text-[#8c8c8c]">
          暂无数据
        </div>
      )}
    </div>
  )
}
