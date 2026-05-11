"use client"

import { useState, useMemo } from "react"
import { useSuperBOMStore } from "@/lib/super-bom-store"
import { useOrderBOMStore } from "@/lib/order-bom-store"
import type { SuperBOMRecord, SuperBOMFilter } from "@/lib/super-bom-types"
import type { FeatureSelection, OrderBOMItem } from "@/lib/order-bom-types"
import { SuperBOMSearchBar } from "./search-bar"
import { SuperBOMActionToolbar } from "./action-toolbar"
import { SuperBOMDataTable } from "./data-table"
import { SuperBOMDetailPanel } from "./detail-panel"
import { SuperBOMCreateEditDialog } from "./create-edit-dialog"
import { VersionCompareDialog } from "./version-compare-dialog"
import { CategorySidebar } from "./category-sidebar"
import { ConfigurePage } from "./configure-page"
import { AttrConfigurePage } from "./attr-configure-page"

const DEFAULT_FILTER: SuperBOMFilter = {
  keyword: "",
  parentMaterialCode: "",
  status: "all",
  version: "",
  responsible: "",
  department: "",
  categoryId: "",
  dateFrom: "",
  dateTo: "",
}

export function SuperBOMPage() {
  const {
    records,
    addRecord,
    updateRecord,
    deleteRecord,
    batchDeleteRecords,
    publishRecord,
    disableRecord,
    enableRecord,
    voidRecord,
    createNewVersion,
  } = useSuperBOMStore()

  const [filter, setFilter] = useState<SuperBOMFilter>(DEFAULT_FILTER)
  const [selectedCategoryId, setSelectedCategoryId] = useState("")
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedRecord, setSelectedRecord] = useState<SuperBOMRecord | null>(null)

  // Dialog states
  const [showCreate, setShowCreate] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editTarget, setEditTarget] = useState<SuperBOMRecord | null>(null)
  const [showCompare, setShowCompare] = useState(false)
  const [compareTarget, setCompareTarget] = useState<SuperBOMRecord | null>(null)

  const { addRecord: addOrderBOM } = useOrderBOMStore()

  // 选配页面：保存后跳转
  const [configuringRecord, setConfiguringRecord] = useState<SuperBOMRecord | null>(null)
  // 属性选配页面
  const [attrConfiguringRecord, setAttrConfiguringRecord] = useState<SuperBOMRecord | null>(null)

  // 处理分类点击：同步到 filter
  const handleCategorySelect = (catId: string) => {
    setSelectedCategoryId(catId)
    const next = { ...filter, categoryId: catId }
    setFilter(next)
  }

  // Filtered records（含分类过滤）
  const filteredRecords = useMemo(() => {
    return records.filter(r => {
      if (filter.keyword) {
        const q = filter.keyword.toLowerCase()
        if (
          !r.productName.toLowerCase().includes(q) &&
          !r.bomCode.toLowerCase().includes(q) &&
          !r.responsible.toLowerCase().includes(q) &&
          !r.parentMaterialCode.toLowerCase().includes(q)
        ) return false
      }
      if (filter.status !== "all" && r.status !== filter.status) return false
      if (filter.version && !r.currentVersion.includes(filter.version)) return false
      if (filter.responsible && !r.responsible.includes(filter.responsible)) return false
      if (filter.department && !r.department.includes(filter.department)) return false
      if (filter.parentMaterialCode && !r.parentMaterialCode.includes(filter.parentMaterialCode)) return false
      if (filter.categoryId && r.categoryId !== filter.categoryId) return false
      if (filter.dateFrom && r.createdAt < filter.dateFrom) return false
      if (filter.dateTo && r.createdAt > filter.dateTo) return false
      return true
    })
  }, [records, filter])

  const selectedRecord1 = selectedIds.length === 1
    ? records.find(r => r.id === selectedIds[0])
    : null

  const handleRowClick = (record: SuperBOMRecord) => {
    setSelectedRecord(record)
  }

  const handleEdit = () => {
    if (!selectedRecord1) return
    setEditTarget(selectedRecord1)
    setShowEdit(true)
  }

  const handleDelete = () => {
    if (selectedIds.length === 0) return
    // 只允许删除创建中状态
    const nonDeletable = selectedIds.filter(id => {
      const r = records.find(x => x.id === id)
      return r && r.status !== "创建中"
    })
    if (nonDeletable.length > 0) {
      alert('只能删除"创建中"状态的模板，请检查选中项。')
      return
    }
    if (!confirm(`确认删除已选中的 ${selectedIds.length} 条超级BOM模板？删除后不可恢复。`)) return
    batchDeleteRecords(selectedIds)
    setSelectedIds([])
    setSelectedRecord(null)
  }

  const handlePublish = () => {
    if (!selectedRecord1) return
    const result = publishRecord(selectedRecord1.id)
    if (!result.success) {
      alert(result.error ?? "发布失败")
      return
    }
    const updated = useSuperBOMStore.getState().records.find(r => r.id === selectedRecord1.id)
    if (updated) setSelectedRecord(updated)
    setSelectedIds([])
  }

  const handleDisable = () => {
    if (!selectedRecord1) return
    if (!confirm("确认禁用该超级BOM模板？禁用后将无法用于生成订单BOM。")) return
    disableRecord(selectedRecord1.id)
    const updated = useSuperBOMStore.getState().records.find(r => r.id === selectedRecord1.id)
    if (updated) setSelectedRecord(updated)
    setSelectedIds([])
  }

  const handleEnable = () => {
    if (!selectedRecord1) return
    if (!confirm("确认取消禁用该超级BOM模板？取消后将恢复可用状态。")) return
    enableRecord(selectedRecord1.id)
    const updated = useSuperBOMStore.getState().records.find(r => r.id === selectedRecord1.id)
    if (updated) setSelectedRecord(updated)
    setSelectedIds([])
  }

  const handleCompare = () => {
    const target = selectedRecord1 ?? selectedRecord
    if (!target) return
    setCompareTarget(target)
    setShowCompare(true)
  }

  const handleNewVersion = () => {
    if (!selectedRecord) return
    const newVer = createNewVersion(selectedRecord.id, "新版本变更内容待填写", "当前用户")
    if (newVer) {
      const updated = useSuperBOMStore.getState().records.find(r => r.id === selectedRecord.id)
      if (updated) setSelectedRecord(updated)
    }
  }

  const handleSaveCreate = (data: Parameters<typeof addRecord>[0]) => {
    const newRec = addRecord(data)
    setSelectedRecord(newRec)
    setShowCreate(false)
    setConfiguringRecord(newRec)
  }

  const handleSaveEdit = (data: Parameters<typeof addRecord>[0]) => {
    if (!editTarget) return
    updateRecord(editTarget.id, {
      productName: data.productName,
      codeLevel1: data.codeLevel1,
      codeLevel2: data.codeLevel2,
      codeLevel3: data.codeLevel3,
      parentMaterialCode: data.parentMaterialCode,
      parentMaterialName: data.parentMaterialName,
      parentMaterialAttr: data.parentMaterialAttr,
      specModel: data.specModel,
      brand: data.brand,
      material: data.material,
      categoryId: data.categoryId,
      categoryName: data.categoryName,
      department: data.department,
      responsible: data.responsible,
      remark: data.remark,
      bomItems: data.bomItems,
      constraints: data.constraints,
      attributeConstraints: data.attributeConstraints,
    })
    const updated = useSuperBOMStore.getState().records.find(r => r.id === editTarget.id)
    if (updated) {
      setSelectedRecord(updated)
    }
    setEditTarget(null)
    setShowEdit(false)
  }

  // Sync detail panel with latest store data
  const liveSelected = selectedRecord
    ? records.find(r => r.id === selectedRecord.id) ?? selectedRecord
    : null

  // 属性选配页面覆盖渲染
  if (attrConfiguringRecord) {
    const liveRec = records.find(r => r.id === attrConfiguringRecord.id) ?? attrConfiguringRecord
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <AttrConfigurePage
          record={liveRec}
          onBack={() => setAttrConfiguringRecord(null)}
          onFinish={(featureSelections: FeatureSelection[], bomItems: OrderBOMItem[]) => {
            addOrderBOM({
              superBomId: liveRec.id,
              superBomName: liveRec.productName,
              projectNo: liveRec.parentMaterialCode,
              orderNo: "",
              categoryId: liveRec.categoryId,
              categoryName: liveRec.categoryName,
              topMaterialCode: liveRec.parentMaterialCode,
              topMaterialName: liveRec.parentMaterialName,
              status: "草稿",
              featureSelections,
              bomItems,
              createdBy: liveRec.responsible,
              businessUnit: liveRec.department,
              remark: `由超级BOM「${liveRec.productName}」属性选配生成`,
            })
            setAttrConfiguringRecord(null)
          }}
        />
      </div>
    )
  }

  // 选配页面覆盖渲染
  if (configuringRecord) {
    // 实时获取最新数据
    const liveRec = records.find(r => r.id === configuringRecord.id) ?? configuringRecord
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <ConfigurePage
          record={liveRec}
          onBack={() => setConfiguringRecord(null)}
          onFinish={(selections) => {
            // 未来：可将 selections 提交生成订单BOM；现在仅提示完成
            alert(`选配完成！已选配 ${Object.keys(selections).length} 个特征类。\n\n${
              Object.entries(selections).map(([fId, sId]) => {
                const feature = liveRec.bomItems.find(b => b.id === fId)
                const sub = feature?.subItems?.find(s => s.id === sId)
                return `${feature?.materialName ?? fId} → ${sub?.materialName ?? sId}`
              }).join('\n')
            }`)
            setConfiguringRecord(null)
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <SuperBOMSearchBar onSearch={(f) => setFilter({ ...f, categoryId: selectedCategoryId })} />

      <SuperBOMActionToolbar
        selectedCount={selectedIds.length}
        selectedRecord={selectedRecord1}
        onAdd={() => setShowCreate(true)}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onPublish={handlePublish}
        onDisable={handleDisable}
        onEnable={handleEnable}
        onVoid={() => {
          if (!selectedRecord1) return
          if (!confirm("确认废弃该超级BOM模板？废弃后不可恢复，请确认该模板已有订单BOM且不再需要维护。")) return
          voidRecord(selectedRecord1.id, "手动废弃")
          setSelectedIds([])
        }}
        onCompareVersions={handleCompare}
        onExport={(format) => alert(`导出为 ${format.toUpperCase()}（演示）`)}
        onConfigure={() => {
          const target = selectedRecord1
          if (!target) return
          setConfiguringRecord(target)
        }}
        onAttrConfigure={() => {
          const target = selectedRecord1
          if (!target) return
          setAttrConfiguringRecord(target)
        }}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* 左侧产品分类树 */}
        <CategorySidebar
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={handleCategorySelect}
        />

        {/* 右侧列表区域 */}
        <div className="flex flex-1 overflow-hidden">
          <SuperBOMDataTable
            data={filteredRecords}
            selectedIds={selectedIds}
            onSelectChange={setSelectedIds}
            onRowClick={handleRowClick}
          />

          {/* 详情面板 */}
          {liveSelected && (
            <SuperBOMDetailPanel
              record={liveSelected}
              onClose={() => setSelectedRecord(null)}
              onNewVersion={handleNewVersion}
            />
          )}
        </div>
      </div>

      {/* 创建对话框 */}
      <SuperBOMCreateEditDialog
        open={showCreate}
        mode="create"
        onClose={() => setShowCreate(false)}
        onSave={handleSaveCreate}
      />

      {/* 编辑对话框 */}
      <SuperBOMCreateEditDialog
        open={showEdit}
        mode="edit"
        initialData={editTarget ?? undefined}
        onClose={() => { setShowEdit(false); setEditTarget(null) }}
        onSave={handleSaveEdit}
      />

      {/* 版本对比对话框 */}
      {compareTarget && (
        <VersionCompareDialog
          open={showCompare}
          onClose={() => { setShowCompare(false); setCompareTarget(null) }}
          record={compareTarget}
        />
      )}
    </div>
  )
}
