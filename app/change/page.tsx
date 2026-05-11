"use client"

import { useState, useMemo, useCallback } from "react"
import { TopHeader } from "@/components/pbom/top-header"
import { Sidebar } from "@/components/pbom/sidebar"
import { TabBar } from "@/components/pbom/tab-bar"
import { ChangeSearchBar } from "@/components/change/search-bar"
import { ChangeActionToolbar } from "@/components/change/action-toolbar"
import { ChangeDataTable } from "@/components/change/data-table"
import { DetailPanel } from "@/components/change/detail-panel"
import { Pagination } from "@/components/pbom/pagination"
import { NewChangeDialog } from "@/components/change/new-change-dialog"
import { CreateECRDialog, type CreateECRData } from "@/components/change/create-ecr-dialog"
import { useChangeStore } from "@/lib/change-store"
import { type ChangeRequest, type ChangeType } from "@/lib/change-types"
import { toast } from "sonner"

type ApprovalAction = 'submit' | 'approve' | 'reject' | 'return' | 'implement' | 'close'

export default function ChangeManagementPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [currentTypeFilter, setCurrentTypeFilter] = useState<ChangeType | 'all'>('all')
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [showECRDialog, setShowECRDialog] = useState(false)
  const [editingECR, setEditingECR] = useState<ChangeRequest | null>(null)
  const [editingChange, setEditingChange] = useState<ChangeRequest | null>(null)
  const [newChangeType, setNewChangeType] = useState<ChangeType>('ECR')

  // 从 store 获取数据和方法
  const { 
    changes,
    affectedItems,
    approvalRecords,
    addChange,
    updateChange,
    deleteChange,
    batchDeleteChanges,
    submitChange,
    approveChange,
    rejectChange,
    returnChange,
    implementChange,
    closeChange,
    convertChange
  } = useChangeStore()

  // 从 store 实时派生 selectedItem，确保保存后详情面板展示最新数据
  const selectedItem = useMemo(() => 
    selectedItemId ? changes.find(c => c.id === selectedItemId) ?? null : null
  , [selectedItemId, changes])

  // 过滤后的数据
  const filteredData = useMemo(() => {
    let result = changes
    
    // 类型过滤
    if (currentTypeFilter !== 'all') {
      result = result.filter(c => c.changeType === currentTypeFilter)
    }
    
    // 搜索过滤
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(c => 
        c.changeNo.toLowerCase().includes(query) ||
        c.title.toLowerCase().includes(query) ||
        c.requestor.toLowerCase().includes(query)
      )
    }
    
    return result
  }, [changes, currentTypeFilter, searchQuery])

  // 分页数据
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredData.slice(start, start + pageSize)
  }, [filteredData, currentPage, pageSize])

  // 新建变更单
  const handleNewChange = useCallback((type: ChangeType) => {
    setNewChangeType(type)
    setEditingChange(null)
    if (type === 'ECR') {
      setEditingECR(null)
      setShowECRDialog(true)
    } else {
      setShowNewDialog(true)
    }
  }, [])

  // 创建 ECR 变更单（完整字段）
  const handleCreateECR = useCallback((data: CreateECRData) => {
    const newChange = addChange({
      changeType: 'ECR',
      title: data.title,
      description: data.reasonDescription || '',
      category: 'design',
      priority: data.priority,
      dueDate: '',
      affectedParts: data.affectedMaterials.map(m => m.materialCode),
      requestor: data.requestor,
      department: data.department,
      reviewer: '',
      approver: '',
      implementor: '',
      // ECR 专有字段
      employeeId: data.employeeId,
      position: data.position,
      company: data.company,
      businessOrg: data.businessOrg,
      ecrType: data.ecrType,
      issueNature: data.issueNature,
      reasonLevel1: data.reasonLevel1,
      reasonLevel2: data.reasonLevel2,
      reasonDescription: data.reasonDescription,
      reasonSupplementary: data.reasonSupplementary,
      affectedEquipment: data.affectedEquipment,
      projectManager: data.projectManager,
      productLine: data.productLine,
      changeLocation: data.changeLocation,
      attachments: data.attachments,
      // 影响物料
      affectedMaterialsList: data.affectedMaterials,
      // 附表（项目/机台信息）
      detailTable: data.detailTableRows.map(r => ({
        projectNo: r.projectNo,
        baseName: r.baseName,
        machineNo: r.machineNo,
        machineType: r.machineType,
        machineCount: r.machineCount,
        position: r.position,
        module: r.module,
        materialCode: r.materialCode,
        changeType: r.changeType,
      })),
      // 影响分析机台（不进附表）
      impactMachineRows: data.impactMachineRows,
    })
    setShowECRDialog(false)
    toast.success(`${newChange.changeNo} 创建成功`)
    setSelectedItemId(newChange.id)
  }, [addChange])

  // 创建新变更单
  const handleCreateChange = useCallback((data: Partial<ChangeRequest>) => {
    const newChange = addChange({
      changeType: data.changeType || newChangeType,
      title: data.title || '',
      description: data.description || '',
      category: data.category || 'design',
      priority: data.priority || 'medium',
      dueDate: data.dueDate || '',
      affectedParts: data.affectedParts || 0,
      requestor: '当前用户',
      department: '研发部',
      reviewer: '',
      approver: '',
      implementor: '',
    })
    setShowNewDialog(false)
    toast.success(`${newChange.changeNo} 创建成功`)
    setSelectedItemId(newChange.id)
  }, [addChange, newChangeType])

  // 选择变化回调
  const handleSelectChange = useCallback((count: number, ids: string[]) => {
    setSelectedIds(ids)
  }, [])

  // 批量删除
  const handleBatchDelete = useCallback(() => {
    if (selectedIds.length === 0) return
    
    batchDeleteChanges(selectedIds)
    toast.success(`已删除 ${selectedIds.length} 条记录`)
    setSelectedIds([])
    setSelectedItemId(null)
  }, [selectedIds, batchDeleteChanges])

  // 批量提交
  const handleBatchSubmit = useCallback(() => {
    if (selectedIds.length === 0) return
    
    let successCount = 0
    selectedIds.forEach(id => {
      const change = changes.find(c => c.id === id)
      if (change && ['draft', 'pending'].includes(change.status)) {
        submitChange(id)
        successCount++
      }
    })
    
    if (successCount > 0) {
      toast.success(`已提交 ${successCount} 条记录`)
    } else {
      toast.error('没有可提交的变更单')
    }
    setSelectedIds([])
  }, [selectedIds, changes, submitChange])

  // 批量转换
  const handleBatchConvert = useCallback((targetType: ChangeType) => {
    if (selectedIds.length === 0) return
    
    let successCount = 0
    selectedIds.forEach(id => {
      const change = changes.find(c => c.id === id)
      if (change && !['closed', 'rejected'].includes(change.status)) {
        try {
          convertChange(id, targetType, {})
          successCount++
        } catch {
          // 跳过错误
        }
      }
    })
    
    if (successCount > 0) {
      toast.success(`已转换 ${successCount} 条记录为 ${targetType}`)
    } else {
      toast.error('没有可转换的变更单')
    }
    setSelectedIds([])
  }, [selectedIds, changes, convertChange])

  // 审批操作
  const handleApproval = useCallback((item: ChangeRequest, action: ApprovalAction) => {
    const currentUser = '当前用户'
    
    switch (action) {
      case 'submit':
        submitChange(item.id)
        toast.success('变更单已提交审批')
        break
      case 'approve':
        approveChange(item.id, '同意', currentUser)
        toast.success('审批通过')
        break
      case 'reject':
        rejectChange(item.id, '驳回', currentUser)
        toast.error('已驳回')
        break
      case 'return':
        returnChange(item.id, '退回修改', currentUser)
        toast.warning('已退回')
        break
      case 'implement':
        implementChange(item.id)
        toast.success('开始实施')
        break
      case 'close':
        closeChange(item.id)
        toast.success('变更单已关闭')
        break
    }
    
    // selectedItem 由 changes 派生，store 更新后自动刷新，无需手动 set
  }, [submitChange, approveChange, rejectChange, returnChange, implementChange, closeChange])

  // 单条转换
  const handleConvert = useCallback((item: ChangeRequest, targetType: ChangeType) => {
    convertChange(item.id, targetType, {})
    toast.success(`已转换为 ${targetType}`)
  }, [convertChange])

  // 编辑变更单（ECR 使用专属对话框，其他类型使用通用对话框）
  const handleEditECR = useCallback((item: ChangeRequest) => {
    if (item.changeType === 'ECR') {
      setEditingECR(item)
      setShowECRDialog(true)
    } else {
      setEditingChange(item)
      setNewChangeType(item.changeType)
      setShowNewDialog(true)
    }
  }, [])

  // 保存编辑后的非 ECR 变更单
  const handleUpdateChange = useCallback((data: Partial<ChangeRequest>) => {
    if (!editingChange) return
    updateChange(editingChange.id, {
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      dueDate: data.dueDate,
    })
    setShowNewDialog(false)
    setEditingChange(null)
    toast.success('变更单已更新')
  }, [editingChange, updateChange])

  // 保存编辑后的 ECR
  const handleUpdateECR = useCallback((data: CreateECRData) => {
    if (!editingECR) return
    updateChange(editingECR.id, {
      title: data.title,
      description: data.reasonDescription || '',
      priority: data.priority,
      employeeId: data.employeeId,
      position: data.position,
      company: data.company,
      businessOrg: data.businessOrg,
      ecrType: data.ecrType,
      issueNature: data.issueNature,
      reasonLevel1: data.reasonLevel1,
      reasonLevel2: data.reasonLevel2,
      reasonDescription: data.reasonDescription,
      reasonSupplementary: data.reasonSupplementary,
      affectedEquipment: data.affectedEquipment,
      projectManager: data.projectManager,
      productLine: data.productLine,
      changeLocation: data.changeLocation,
      attachments: data.attachments,
      affectedMaterialsList: data.affectedMaterials,
      detailTable: data.detailTableRows.map(r => ({
        projectNo: r.projectNo,
        baseName: r.baseName,
        machineNo: r.machineNo,
        machineType: r.machineType,
        machineCount: r.machineCount,
        position: r.position,
        module: r.module,
        materialCode: r.materialCode,
        changeType: r.changeType,
      })),
      impactMachineRows: data.impactMachineRows,
    })
    setShowECRDialog(false)
    setEditingECR(null)
    toast.success('ECR 已更新')
  }, [editingECR, updateChange])

  // 查看详情
  const handleViewDetail = useCallback((item: ChangeRequest) => {
    setSelectedItemId(item.id)
  }, [])

  // 获取当前选中项的影响项和审批记录
  const currentAffectedItems = selectedItem 
    ? affectedItems[selectedItem.id] || []
    : []
  
  const currentApprovalRecords = selectedItem
    ? approvalRecords[selectedItem.id] || []
    : []

  return (
    <div className="h-screen flex flex-col bg-[#f0f2f5] overflow-hidden">
      {/* 顶部导航栏 */}
      <TopHeader onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
      
      <div className="flex flex-1 overflow-hidden">
        {/* 左侧导航栏 */}
        <Sidebar collapsed={sidebarCollapsed} />
        
        {/* 主内容区 */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* 标签页导航 */}
          <TabBar />
          
          {/* 搜索筛选栏 */}
          <ChangeSearchBar 
            onSearch={setSearchQuery}
            onTypeFilter={setCurrentTypeFilter}
          />
          
          {/* 操作工具栏 */}
          <ChangeActionToolbar 
            selectedCount={selectedIds.length}
            currentType={currentTypeFilter}
            onNewChange={handleNewChange}
            onBatchDelete={handleBatchDelete}
            onBatchSubmit={handleBatchSubmit}
            onBatchConvert={handleBatchConvert}
          />
          
          <div className="flex flex-1 overflow-hidden">
            {/* 数据表格 */}
            <ChangeDataTable 
              data={paginatedData} 
              searchQuery={searchQuery}
              onSelectChange={handleSelectChange}
              onViewDetail={handleViewDetail}
              onEdit={handleEditECR}
              onConvert={handleConvert}
              onApproval={handleApproval}
              selectedIds={selectedIds}
            />
            
            {/* 详情面板 */}
            {selectedItem && (
              <DetailPanel 
                item={selectedItem} 
                onClose={() => setSelectedItemId(null)}
                onViewDetail={handleViewDetail}
                onEdit={handleEditECR}
                onApproval={handleApproval}
                affectedItems={currentAffectedItems}
                approvalRecords={currentApprovalRecords}
              />
            )}
          </div>
          
          {/* 分页 */}
          <Pagination
            total={filteredData.length}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </main>
      </div>

      {/* 新建/编辑变更单对话框（非ECR类型） */}
      <NewChangeDialog 
        open={showNewDialog}
        onOpenChange={(open) => {
          setShowNewDialog(open)
          if (!open) setEditingChange(null)
        }}
        defaultType={newChangeType}
        onSubmit={editingChange ? handleUpdateChange : handleCreateChange}
        initialData={editingChange || undefined}
      />

      {/* 新建/编辑ECR申请单对话框 */}
      <CreateECRDialog
        open={showECRDialog}
        onOpenChange={(open) => {
          setShowECRDialog(open)
          if (!open) setEditingECR(null)
        }}
        onCreate={editingECR ? handleUpdateECR : handleCreateECR}
        initialData={editingECR ? {
          title: editingECR.title,
          requestor: editingECR.requestor,
          employeeId: editingECR.employeeId || '',
          position: editingECR.position || '',
          company: editingECR.company || '',
          department: editingECR.department,
          businessOrg: editingECR.businessOrg || '',
          ecrType: editingECR.ecrType || '',
          issueNature: editingECR.issueNature || '',
          reasonLevel1: editingECR.reasonLevel1 || '',
          reasonLevel2: editingECR.reasonLevel2 || '',
          reasonDescription: editingECR.reasonDescription || editingECR.description,
          reasonSupplementary: editingECR.reasonSupplementary || '',
          affectedEquipment: editingECR.affectedEquipment || '',
          projectManager: editingECR.projectManager || '',
          productLine: editingECR.productLine || '',
          changeLocation: editingECR.changeLocation || '',
          priority: editingECR.priority,
          attachments: editingECR.attachments || [],
          affectedMaterials: editingECR.affectedMaterialsList || [],
          detailTableRows: (editingECR.detailTable || []).map(r => ({
            projectNo: r.projectNo || '',
            baseName: r.baseName || '',
            machineNo: r.machineNo || '',
            machineType: r.machineType || '',
            machineCount: r.machineCount || 0,
            position: r.position || '',
            module: r.module || '',
            changeType: r.changeType || '',
            materialCode: r.materialCode || '',
            materialName: '',
          })),
          impactMachineRows: (editingECR.impactMachineRows || []).map(r => ({
            projectNo: r.projectNo || '',
            baseName: r.baseName || '',
            machineNo: r.machineNo || '',
            machineType: r.machineType || '',
            machineCount: r.machineCount || 0,
            position: r.position || '',
            module: r.module || '',
            changeType: r.changeType || '',
            materialCode: r.materialCode || '',
            materialName: r.materialName || '',
          })),
        } : undefined}
      />
    </div>
  )
}
