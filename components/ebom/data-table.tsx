"use client"

import { useState } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import { 
  type EBOMRecord,
  bomStatusMap,
  checkoutStatusMap,
} from "@/lib/ebom-types"

interface EBOMDataTableProps {
  data: EBOMRecord[]
  selectedIds: string[]
  onSelectChange: (ids: string[]) => void
  onRowClick: (item: EBOMRecord) => void
  onOpen: (item: EBOMRecord) => void
  onCheckout: (item: EBOMRecord) => void
  onViewProject: (item: EBOMRecord) => void
  onEditRemark: (item: EBOMRecord) => void
  onBindProject: (item: EBOMRecord) => void
}

export function EBOMDataTable({
  data,
  selectedIds,
  onSelectChange,
  onRowClick,
  onOpen,
  onCheckout,
  onViewProject,
  onEditRemark,
  onBindProject,
}: EBOMDataTableProps) {
  const selectedSet = new Set(selectedIds)
  const selectAll = data.length > 0 && data.every(item => selectedSet.has(item.id))

  const handleSelectAll = () => {
    if (selectAll) {
      onSelectChange([])
    } else {
      onSelectChange(data.map(item => item.id))
    }
  }

  const handleSelectRow = (id: string) => {
    if (selectedSet.has(id)) {
      onSelectChange(selectedIds.filter(i => i !== id))
    } else {
      onSelectChange([...selectedIds, id])
    }
  }

  return (
    <div className="flex-1 overflow-auto bg-white">
      <table className="w-full text-sm border-collapse">
        <thead className="sticky top-0 z-10">
          <tr className="bg-[#f5f7fa] border-b border-[#e5e9ef]">
            <th className="w-10 p-2 text-center border-r border-[#e5e9ef]">
              <Checkbox 
                checked={selectAll}
                onCheckedChange={handleSelectAll}
              />
            </th>
            <th className="w-14 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">序号</th>
            <th className="w-28 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">物料编码</th>
            <th className="w-40 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">物料名称</th>
            <th className="w-16 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">BOM状态</th>
            <th className="w-16 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">是否生效</th>
            <th className="w-16 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">检出人</th>
            <th className="w-16 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">检出状态</th>
            <th className="w-20 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">ERP版本号</th>
            <th className="w-16 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">修订版</th>
            <th className="w-16 p-2 text-center text-[#333] font-medium border-r border-[#e5e9ef]">过程版</th>
            <th className="w-32 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">规格型号</th>
            <th className="w-20 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">品牌</th>
            <th className="w-24 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">材质</th>
            <th className="w-24 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">表面处理</th>
            <th className="w-28 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">旧物料编码</th>
            <th className="w-36 p-2 text-left text-[#333] font-medium border-r border-[#e5e9ef]">关联项目</th>
            <th className="w-44 p-2 text-center text-[#333] font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item, index) => {
            const isSelected = selectedSet.has(item.id)
            const statusInfo = bomStatusMap[item.bomStatus]
            const checkoutInfo = checkoutStatusMap[item.checkoutStatus]
            
            return (
              <tr 
                key={item.id}
                className={cn(
                  "border-b border-[#e5e9ef] hover:bg-[#f5f7fa] cursor-pointer transition-colors",
                  index % 2 === 1 && "bg-[#fafbfc]",
                  isSelected && "bg-[#e6f7ff]"
                )}
                onClick={() => onRowClick(item)}
              >
                <td className="p-2 text-center border-r border-[#e5e9ef]" onClick={(e) => e.stopPropagation()}>
                  <Checkbox 
                    checked={isSelected}
                    onCheckedChange={() => handleSelectRow(item.id)}
                  />
                </td>
                <td className="p-2 text-center text-[#666] border-r border-[#e5e9ef]">{index + 1}</td>
                <td className="p-2 text-[#333] border-r border-[#e5e9ef]">{item.materialCode}</td>
                <td className="p-2 text-[#333] border-r border-[#e5e9ef] truncate max-w-40" title={item.materialName}>
                  {item.materialName}
                </td>
                <td className="p-2 text-center border-r border-[#e5e9ef]">
                  <span 
                    className="px-2 py-0.5 rounded text-xs"
                    style={{ 
                      color: statusInfo.color, 
                      backgroundColor: statusInfo.bgColor,
                      border: `1px solid ${statusInfo.color}20`
                    }}
                  >
                    {statusInfo.label}
                  </span>
                </td>
                <td className="p-2 text-center border-r border-[#e5e9ef]">
                  {item.isEffective && (
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#52c41a]">
                      <span className="text-white text-xs">&#10003;</span>
                    </span>
                  )}
                </td>
                <td className="p-2 text-center text-[#666] border-r border-[#e5e9ef]">{item.checkoutBy}</td>
                <td className="p-2 text-center border-r border-[#e5e9ef]">
                  <span className="flex items-center justify-center gap-1">
                    <span 
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: checkoutInfo.color }}
                    ></span>
                    <span style={{ color: checkoutInfo.color }}>{checkoutInfo.label}</span>
                  </span>
                </td>
                <td className="p-2 text-center text-[#666] border-r border-[#e5e9ef]">{item.erpVersion}</td>
                <td className="p-2 text-center text-[#666] border-r border-[#e5e9ef]">{item.revisionVersion}</td>
                <td className="p-2 text-center text-[#666] border-r border-[#e5e9ef]">{item.processVersion}</td>
                <td className="p-2 text-[#333] border-r border-[#e5e9ef] truncate max-w-32" title={item.specModel}>
                  {item.specModel}
                </td>
                <td className="p-2 text-[#333] border-r border-[#e5e9ef]">{item.brand}</td>
                <td className="p-2 text-[#333] border-r border-[#e5e9ef]">{item.material}</td>
                <td className="p-2 text-[#333] border-r border-[#e5e9ef]">{item.surfaceTreatment}</td>
                <td className="p-2 text-[#333] border-r border-[#e5e9ef]">{item.oldMaterialCode}</td>
                <td className="p-2 border-r border-[#e5e9ef]">
                  {item.linkedProjectCode ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] font-mono text-[#1677ff] leading-none">{item.linkedProjectCode}</span>
                      <span className="text-[11px] text-[#555] truncate max-w-[130px]" title={item.linkedProjectName}>{item.linkedProjectName}</span>
                    </div>
                  ) : (
                    <span className="text-[#ccc] text-xs">-</span>
                  )}
                </td>
                <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      className="text-[#4a90d9] hover:text-[#3a7bc8] hover:underline"
                      onClick={() => onOpen(item)}
                    >
                      打开
                    </button>
                    <button
                      className="text-[#4a90d9] hover:text-[#3a7bc8] hover:underline"
                      onClick={() => onCheckout(item)}
                    >
                      检出
                    </button>
                    <button
                      className="text-[#4a90d9] hover:text-[#3a7bc8] hover:underline"
                      onClick={() => onBindProject(item)}
                    >
                      项目
                    </button>
                    <button
                      className="text-[#4a90d9] hover:text-[#3a7bc8] hover:underline"
                      onClick={() => onEditRemark(item)}
                    >
                      编辑备注
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      
      {data.length === 0 && (
        <div className="flex items-center justify-center h-40 text-[#999]">
          暂无数据
        </div>
      )}
    </div>
  )
}
