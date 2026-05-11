"use client"

import { useState } from "react"
import { Checkbox } from "@/components/ui/checkbox"
import { type Material } from "@/lib/pbom-types"
import { cn } from "@/lib/utils"

interface DataTableProps {
  data: Material[]
  searchQuery?: string
}

export function DataTable({ data, searchQuery = "" }: DataTableProps) {
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())
  const [selectAll, setSelectAll] = useState(false)

  const filteredData = data.filter(
    (item) =>
      item.materialCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.materialName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedRows(new Set())
    } else {
      setSelectedRows(new Set(filteredData.map((item) => item.id)))
    }
    setSelectAll(!selectAll)
  }

  const handleSelectRow = (id: string) => {
    const newSelected = new Set(selectedRows)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedRows(newSelected)
    setSelectAll(newSelected.size === filteredData.length)
  }

  const columns = [
    { key: "materialCode", label: "物料编码", width: "w-28" },
    { key: "materialName", label: "物料名称", width: "w-36" },
    { key: "specification", label: "规格型号", width: "w-24" },
    { key: "brand", label: "品牌", width: "w-20" },
    { key: "material", label: "材质", width: "w-24" },
    { key: "surfaceTreatment", label: "表面处理", width: "w-24" },
    { key: "heatTreatment", label: "热处理", width: "w-20" },
    { key: "oldMaterialCode", label: "旧物料编码", width: "w-24" },
  ]

  return (
    <div className="flex-1 overflow-auto bg-white">
      <table className="w-full text-xs">
        <thead className="bg-[#f5f7fa] sticky top-0">
          <tr className="border-b border-[#e5e9ef]">
            <th className="w-10 px-2 py-2.5 text-left">
              <Checkbox
                checked={selectAll}
                onCheckedChange={handleSelectAll}
                className="h-3.5 w-3.5"
              />
            </th>
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn(
                  "px-2 py-2.5 text-left font-medium text-[#333]",
                  col.width
                )}
              >
                {col.label}
              </th>
            ))}
            <th className="px-2 py-2.5 text-left font-medium text-[#333] w-28">
              操作
            </th>
            <th className="px-2 py-2.5 text-left font-medium text-[#333] w-12">
              更多
            </th>
          </tr>
        </thead>
        <tbody>
          {filteredData.map((item, index) => (
            <tr
              key={item.id}
              className={cn(
                "border-b border-[#e5e9ef] hover:bg-[#f0f5fa] transition-colors",
                index % 2 === 0 ? "bg-white" : "bg-[#fafbfc]"
              )}
            >
              <td className="px-2 py-2">
                <Checkbox
                  checked={selectedRows.has(item.id)}
                  onCheckedChange={() => handleSelectRow(item.id)}
                  className="h-3.5 w-3.5"
                />
              </td>
              <td className="px-2 py-2 text-[#333]">{item.materialCode}</td>
              <td className="px-2 py-2 text-[#4a90d9] cursor-pointer hover:underline">
                {item.materialName}
              </td>
              <td className="px-2 py-2 text-[#666]">{item.specification}</td>
              <td className="px-2 py-2 text-[#666]">{item.brand}</td>
              <td className="px-2 py-2 text-[#666]">{item.material}</td>
              <td className="px-2 py-2 text-[#666]">{item.surfaceTreatment}</td>
              <td className="px-2 py-2 text-[#666]">{item.heatTreatment}</td>
              <td className="px-2 py-2 text-[#666]">{item.oldMaterialCode}</td>
              <td className="px-2 py-2">
                <div className="flex items-center gap-2">
                  <button className="text-[#4a90d9] hover:underline">编辑</button>
                  <button className="text-[#4a90d9] hover:underline">查看</button>
                  <button className="text-[#4a90d9] hover:underline">关系</button>
                </div>
              </td>
              <td className="px-2 py-2">
                <button className="text-[#999] hover:text-[#666]">
                  ...
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
