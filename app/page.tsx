"use client"

import { useState, useMemo } from "react"
import { TopHeader } from "@/components/pbom/top-header"
import { Sidebar } from "@/components/pbom/sidebar"
import { TabBar } from "@/components/pbom/tab-bar"
import { SearchBar } from "@/components/pbom/search-bar"
import { ActionToolbar } from "@/components/pbom/action-toolbar"
import { DataTable } from "@/components/pbom/data-table"
import { Pagination } from "@/components/pbom/pagination"
import { mockMaterials } from "@/lib/pbom-types"

// 变更管理组件
import { ChangeSearchBar } from "@/components/change/search-bar"
import { ChangeActionToolbar } from "@/components/change/action-toolbar"
import { ChangeDataTable } from "@/components/change/data-table"
import { DetailPanel } from "@/components/change/detail-panel"
import { ChangeDetailDialog } from "@/components/change/detail-dialog"
import { ECRDetailDialog } from "@/components/change/ecr-detail-dialog"
import { ECNDetailDialog } from "@/components/change/ecn-detail-dialog"
import { CreateDialog, type CreateChangeData } from "@/components/change/create-dialog"
import { CreateECRDialog, type CreateECRData } from "@/components/change/create-ecr-dialog"
import { ConvertDialog } from "@/components/change/convert-dialog"
import { ApprovalDialog } from "@/components/change/approval-dialog"
import { useChangeStore } from "@/lib/change-store"
import { type ChangeRequest, type ChangeType, type ChangeCategory, type ChangePriority } from "@/lib/change-types"

// EBOM管理组件
import { EBOMSearchBar } from "@/components/ebom/search-bar"
import { EBOMActionToolbar } from "@/components/ebom/action-toolbar"
import { EBOMDataTable } from "@/components/ebom/data-table"
import { EBOMDetailPanel } from "@/components/ebom/detail-panel"
import { CreateEBOMDialog } from "@/components/ebom/create-dialog"
import { SubmitDialog as EBOMSubmitDialog } from "@/components/ebom/submit-dialog"
import { LongLeadTimeDialog, LongLeadTimePage } from "@/components/ebom/long-lead-time-dialog"
import { ProjectBindDialog } from "@/components/ebom/project-bind-dialog"
import { useEBOMStore } from "@/lib/ebom-store"
import { type EBOMRecord, type EBOMStatus } from "@/lib/ebom-types"

// 业务流程管理组件
import { FlowVisualization } from "@/components/workflow/flow-visualization"
import { ECRToECNDialog, ApproveECNDialog, RejectDialog } from "@/components/workflow/convert-dialogs"
import { useWorkflowStore, type WorkflowInstance } from "@/lib/workflow-store"

// 标准工时管理
import { StandardHoursPage } from "@/components/standard-hours"

// 物料认证管理


// 替代料管理
import { SubstituteMaterialPage } from "@/components/substitute-material/substitute-material-page"
// 超级BOM管理
import { SuperBOMPage } from "@/components/super-bom/super-bom-page"
// 订单BOM管理
import { OrderBOMPage } from "@/components/order-bom/order-bom-page"
// 优限选管理
import { PreferRestrictPage } from "@/components/prefer-restrict/prefer-restrict-page"
// BOM权限管理
import { BomPermissionPage } from "@/components/system/bom-permission-page"
// 标准元数据管理
import { MetadataPage } from "@/components/metadata/metadata-page"

// 物料认证流程子模块
import { SampleImportPage } from "@/components/material-cert-flow/sample-import-page"
import { SmallBatchPage } from "@/components/material-cert-flow/small-batch-page"
import { PPAPPage } from "@/components/material-cert-flow/ppap-page"
import { SpecialApprovalPage } from "@/components/material-cert-flow/special-approval-page"
import { CertFlowProvider } from "@/components/material-cert-flow/cert-flow-store"

// 问题管理组件
import { IssueSearchBar } from "@/components/issue/search-bar"
import { IssueActionToolbar } from "@/components/issue/action-toolbar"
import { IssueDataTable } from "@/components/issue/data-table"
import { IssueDetailPanel } from "@/components/issue/detail-panel"
import { CreateIssueDialog } from "@/components/issue/create-dialog"
import { ConvertToECRDialog } from "@/components/issue/convert-ecr-dialog"
import { useIssueStore } from "@/lib/issue-store"
import { 
  type Issue, 
  type IssueStatus, 
  type IssueSource, 
  type IssueType, 
  type IssueSeverity,
  type IssueNature,
} from "@/lib/issue-types"

type ApprovalAction = 'submit' | 'approve' | 'reject' | 'return' | 'implement' | 'close'

export default function PLMPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [activeMenu, setActiveMenu] = useState("ebom")
  const [selectedCount, setSelectedCount] = useState(0)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  
  // 变更管理状态
  const [selectedChangeItem, setSelectedChangeItem] = useState<ChangeRequest | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showCreateECRDialog, setShowCreateECRDialog] = useState(false)  // ECR创建弹窗
  const [editingECR, setEditingECR] = useState<ChangeRequest | null>(null)  // 当前编辑的ECR
  const [showConvertDialog, setShowConvertDialog] = useState(false)
  const [showApprovalDialog, setShowApprovalDialog] = useState(false)
  const [showChangeDetailDialog, setShowChangeDetailDialog] = useState(false)  // 变更详情弹窗
  const [convertSourceItem, setConvertSourceItem] = useState<ChangeRequest | null>(null)
  const [approvalItem, setApprovalItem] = useState<ChangeRequest | null>(null)
  const [approvalAction, setApprovalAction] = useState<ApprovalAction>('submit')
  const [defaultChangeType, setDefaultChangeType] = useState<ChangeType>("ECN")

  // EBOM管理状态
  const [selectedEBOMItem, setSelectedEBOMItem] = useState<EBOMRecord | null>(null)
  const [showCreateEBOMDialog, setShowCreateEBOMDialog] = useState(false)
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [submitItem, setSubmitItem] = useState<EBOMRecord | null>(null)
  const [showLongLeadTimeDialog, setShowLongLeadTimeDialog] = useState(false)
  const [showProjectBindDialog, setShowProjectBindDialog] = useState(false)
  const [projectBindTarget, setProjectBindTarget] = useState<EBOMRecord | null>(null)
  const [ebomFilters, setEBOMFilters] = useState<{
    materialCode: string
    materialName: string
    bomStatus: EBOMStatus | 'all'
  }>({ materialCode: '', materialName: '', bomStatus: 'all' })

  // 业务流程管理状态
  const [currentWorkflow, setCurrentWorkflow] = useState<WorkflowInstance | null>(null)
  const [showECRToECNDialog, setShowECRToECNDialog] = useState(false)
  const [showApproveECNDialog, setShowApproveECNDialog] = useState(false)
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [workflowECR, setWorkflowECR] = useState<ChangeRequest | null>(null)
  const [workflowECN, setWorkflowECN] = useState<ChangeRequest | null>(null)

  // 问题管理状态
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null)
  const [showCreateIssueDialog, setShowCreateIssueDialog] = useState(false)
  const [showConvertToECRDialog, setShowConvertToECRDialog] = useState(false)
  const [convertIssue, setConvertIssue] = useState<Issue | null>(null)
  const [issueFilters, setIssueFilters] = useState<{
    keyword: string
    status: IssueStatus | 'all'
    source: IssueSource | 'all'
    majorCategory: string
    projectNo: string
    projectBase: string
  }>({ keyword: '', status: 'all', source: 'all', majorCategory: 'all', projectNo: '', projectBase: '' })

  // 使用Store管理变更数据
  const { 
    changes, 
    addChange, 
    updateChange,
    batchDeleteChanges,
    submitChange,
    approveChange,
    rejectChange,
    returnChange,
    implementChange,
    closeChange,
    convertChange,
    affectedItems,
    approvalRecords
  } = useChangeStore()

  // 使用Store管理EBOM数据
  const {
    records: ebomRecords,
    bomItems: ebomBomItems,
    addRecord: addEBOMRecord,
    updateRecord: updateEBOMRecord,
    deleteRecord: deleteEBOMRecord,
    batchDeleteRecords: batchDeleteEBOMRecords,
    submitBOM,
    withdrawRelease,
    checkoutBOM,
    checkinBOM,
    cancelCheckout,
    getLatestReleasedStructure,
    getLatestReferenceStructure,
    getBOMItems,
    addBOMItem,
    removeBOMItem,
    bindProject,
    unbindProject,
  } = useEBOMStore()

  // 使用Store管理业务流程
  const {
    instances: workflows,
    createWorkflow,
    linkECR,
    linkECN,
    convertECRToECN,
    approveECNAndReleaseBOM,
    cancelWorkflow,
    getWorkflowByEBOMId,
    getWorkflowByChangeId,
  } = useWorkflowStore()

  // 使用Store管理问题数据
  const {
    issues,
    addIssue,
    updateIssue,
    deleteIssue,
    updateStatus: updateIssueStatus,
    assignIssue,
    submitAnalysis,
    convertToECR,
    closeIssue,
    rejectIssue,
    getIssueById,
  } = useIssueStore()

  // 根据当前菜单确定显示的模���和过滤类型
  const changeMenuTypes: Record<string, ChangeType | 'all'> = {
    'ecn': 'ECN',
    'eco': 'ECO',
    'ecr': 'ECR',
    'dcn': 'DCN',
  }
  
  const isChangeModule = ['ecn', 'eco', 'ecr', 'dcn'].includes(activeMenu)
  const isEBOMModule = activeMenu === 'ebom'
  const isIssueModule = activeMenu === 'issue'
  const isMaterialModule = activeMenu === 'material-list' || activeMenu === 'code-generator'
  const isStandardHoursModule = activeMenu === 'standard-hours'
  const isCertSampleImport = activeMenu === 'cert-sample-import'
  const isCertSmallBatch = activeMenu === 'cert-small-batch'
  const isCertPPAP = activeMenu === 'cert-ppap'
  const isCertSpecialApproval = activeMenu === 'cert-special-approval'
  const isSubstituteMaterial = activeMenu === 'substitute-material'
  const isPreferRestrictMgmt = activeMenu === 'prefer-restrict-mgmt'
  const isSuperBOM = activeMenu === 'super-bom'
  const isOrderBOM = activeMenu === 'order-bom'
  const isStandardMetadata = activeMenu === 'standard-metadata'
  const isLongLeadTime = activeMenu === 'long-lead-time'
  const isBOMPermission = activeMenu === 'bom-permission'
  const isAnyCertFlow = isCertSampleImport || isCertSmallBatch || isCertPPAP || isCertSpecialApproval
  const currentChangeType = changeMenuTypes[activeMenu] || 'all'

  // 过滤后的变更单数据
  const filteredChangeData = useMemo(() => {
    let result = changes
    
    if (currentChangeType !== 'all') {
      result = result.filter(c => c.changeType === currentChangeType)
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(c => 
        c.changeNo.toLowerCase().includes(query) ||
        c.title.toLowerCase().includes(query) ||
        c.requestor.toLowerCase().includes(query)
      )
    }
    
    return result
  }, [changes, currentChangeType, searchQuery])

  // 过滤后的EBOM数据
  const filteredEBOMData = useMemo(() => {
    let result = ebomRecords
    
    if (ebomFilters.materialCode) {
      result = result.filter(r => r.materialCode.includes(ebomFilters.materialCode))
    }
    if (ebomFilters.materialName) {
      result = result.filter(r => r.materialName.includes(ebomFilters.materialName))
    }
    if (ebomFilters.bomStatus !== 'all') {
      result = result.filter(r => r.bomStatus === ebomFilters.bomStatus)
    }
    
    return result
  }, [ebomRecords, ebomFilters])

  // 过滤后的问题数据
  const filteredIssueData = useMemo(() => {
    let result = issues
    if (issueFilters.keyword) {
      const q = issueFilters.keyword.toLowerCase()
      result = result.filter(i =>
        i.issueNo.toLowerCase().includes(q) ||
        i.title.toLowerCase().includes(q) ||
        (i.description || '').toLowerCase().includes(q)
      )
    }
    if (issueFilters.status !== 'all') {
      result = result.filter(i => i.status === issueFilters.status)
    }
    if (issueFilters.source !== 'all') {
      result = result.filter(i => i.source === issueFilters.source)
    }
    if (issueFilters.majorCategory && issueFilters.majorCategory !== 'all') {
      result = result.filter(i => i.majorCategory === issueFilters.majorCategory)
    }
    if (issueFilters.projectNo) {
      const q = issueFilters.projectNo.toLowerCase()
      result = result.filter(i => (i.projectNo || '').toLowerCase().includes(q))
    }
    if (issueFilters.projectBase) {
      const q = issueFilters.projectBase.toLowerCase()
      result = result.filter(i =>
        (i.projectBase || '').toLowerCase().includes(q) ||
        (i.customerBase || '').toLowerCase().includes(q)
      )
    }
    return result
  }, [issues, issueFilters])

  const totalItems = isChangeModule 
    ? filteredChangeData.length 
    : isEBOMModule 
      ? filteredEBOMData.length 
      : isIssueModule
        ? filteredIssueData.length
        : 109068

// 变更管理操作
  const handleNewChange = (type: ChangeType) => {
    setDefaultChangeType(type)
    if (type === 'ECR') {
      setShowCreateECRDialog(true)  // ECR使用专用创建对话框
    } else {
      setShowCreateDialog(true)
    }
  }

  const handleCreateChange = (data: CreateChangeData) => {
    const newChange = addChange({
      changeType: data.changeType,
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      dueDate: data.dueDate,
      affectedParts: data.affectedParts.map(p => p.partNo),
      requestor: data.requestor,
      department: data.department,
      reviewer: '',
      approver: '',
      implementor: '',
    })
    
    data.affectedParts.forEach(part => {
      useChangeStore.getState().addAffectedItem(newChange.id, {
        partNo: part.partNo,
        partName: part.partName,
        revision: 'A',
        changeContent: part.changeContent,
        beforeValue: part.beforeValue,
        afterValue: part.afterValue,
      })
    })
    
    setShowCreateDialog(false)
  }

  // 处理ECR创建
  const handleCreateECR = (data: CreateECRData) => {
    addChange({
      changeType: 'ECR',
      title: data.title,
      description: data.reasonDescription,
      category: 'design',
      priority: data.priority,
      dueDate: '',
      affectedParts: data.affectedMaterials.map(m => m.materialCode),
      requestor: data.requestor,
      department: data.department,
      reviewer: data.projectManager || '',
      approver: '',
      implementor: '',
      // ECR特有字段
      employeeId: data.employeeId,
      position: data.position,
      company: data.company,
      businessOrg: data.businessOrg,
      ecrType: data.ecrType,
      reasonLevel1: data.reasonLevel1,
      reasonLevel2: data.reasonLevel2,
      reasonDescription: data.reasonDescription,
      reasonSupplementary: data.reasonSupplementary,
      affectedEquipment: data.affectedEquipment,
      projectManager: data.projectManager,
      productLine: data.productLine,
      changeLocation: data.changeLocation,
      attachments: data.attachments,
      // 影响物料列表（用于影响分析页签）
      affectedMaterialsList: data.affectedMaterials,
      // 附表数据（分组1 + 影响分析页签的机台信息）
      detailTable: data.detailTableRows.map(r => ({
        projectNo: r.projectNo,
        baseName: r.baseName,
        machineType: r.machineType,
        machineCount: r.machineCount,
        position: r.position,
        module: r.module,
        materialCode: r.materialCode,
        changeType: r.changeType,
      })),
    })
    
    setShowCreateECRDialog(false)
  }

  // 编辑ECR：从详情弹窗触发
  const handleEditECRFromDetail = (item: ChangeRequest) => {
    setEditingECR(item)
    setShowChangeDetailDialog(false)
    setShowCreateECRDialog(true)
  }

  // 保存编辑后的ECR
  const handleUpdateECR = (data: CreateECRData) => {
    if (!editingECR) return
    updateChange(editingECR.id, {
      title: data.title,
      description: data.reasonDescription,
      priority: data.priority,
      requestor: data.requestor,
      department: data.department,
      reviewer: data.projectManager || '',
      employeeId: data.employeeId,
      position: data.position,
      company: data.company,
      businessOrg: data.businessOrg,
      ecrType: data.ecrType,
      reasonLevel1: data.reasonLevel1,
      reasonLevel2: data.reasonLevel2,
      reasonDescription: data.reasonDescription,
      reasonSupplementary: data.reasonSupplementary,
      affectedEquipment: data.affectedEquipment,
      projectManager: data.projectManager,
      productLine: data.productLine,
      changeLocation: data.changeLocation,
      attachments: data.attachments,
      // 同步影响物料列表
      affectedMaterialsList: data.affectedMaterials,
      affectedParts: data.affectedMaterials.map(m => m.materialCode),
      // 同步附表数据
      detailTable: data.detailTableRows.map(r => ({
        projectNo: r.projectNo,
        baseName: r.baseName,
        machineType: r.machineType,
        machineCount: r.machineCount,
        position: r.position,
        module: r.module,
        materialCode: r.materialCode,
        changeType: r.changeType,
      })),
    })
    setShowCreateECRDialog(false)
    setEditingECR(null)
  }

  const handleOpenConvert = (item: ChangeRequest, targetType?: ChangeType) => {
    setConvertSourceItem(item)
    setShowConvertDialog(true)
  }

  const handleConvert = (targetType: ChangeType, data: Partial<ChangeRequest>) => {
    if (!convertSourceItem) return
    
    const newChange = convertChange(convertSourceItem.id, targetType, data)
    setShowConvertDialog(false)
    setConvertSourceItem(null)
    
    const menuMap: Record<ChangeType, string> = {
      'ECN': 'ecn',
      'ECO': 'eco',
      'ECR': 'ecr',
      'DCN': 'dcn',
    }
    setActiveMenu(menuMap[targetType])
    setSelectedChangeItem(newChange)
  }

  const handleSelectChange = (count: number, ids: string[]) => {
    setSelectedCount(count)
    setSelectedIds(ids)
  }

  const openApprovalDialog = (item: ChangeRequest, action: ApprovalAction) => {
    setApprovalItem(item)
    setApprovalAction(action)
    setShowApprovalDialog(true)
  }

  const handleApproval = (comment: string, approver: string) => {
    if (!approvalItem) return
    
    switch (approvalAction) {
      case 'submit':
        submitChange(approvalItem.id)
        break
      case 'approve':
        approveChange(approvalItem.id, comment, approver)
        break
      case 'reject':
        rejectChange(approvalItem.id, comment, approver)
        break
      case 'return':
        returnChange(approvalItem.id, comment, approver)
        break
      case 'implement':
        implementChange(approvalItem.id)
        break
      case 'close':
        closeChange(approvalItem.id)
        break
    }
    
    const updated = useChangeStore.getState().changes.find(c => c.id === approvalItem.id)
    if (updated) {
      setSelectedChangeItem(updated)
    }
    
    setShowApprovalDialog(false)
    setApprovalItem(null)
  }

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) return
    batchDeleteChanges(selectedIds)
    setSelectedIds([])
    setSelectedCount(0)
    setSelectedChangeItem(null)
  }

  const handleBatchSubmit = () => {
    selectedIds.forEach(id => submitChange(id))
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleViewRelatedChange = (item: ChangeRequest) => {
    setSelectedChangeItem(item)
    setShowChangeDetailDialog(true)  // 打开弹窗
    const menuMap: Record<ChangeType, string> = {
      'ECN': 'ecn',
      'ECO': 'eco',
      'ECR': 'ecr',
      'DCN': 'dcn',
    }
    setActiveMenu(menuMap[item.changeType])
  }

  // 业务流程操作
  const handleOpenECRToECN = (workflow: WorkflowInstance) => {
    setCurrentWorkflow(workflow)
    if (workflow.linkedECRId) {
      const ecr = changes.find(c => c.id === workflow.linkedECRId)
      if (ecr) {
        setWorkflowECR(ecr)
        setShowECRToECNDialog(true)
      }
    }
  }

  const handleOpenApproveECN = (workflow: WorkflowInstance) => {
    setCurrentWorkflow(workflow)
    if (workflow.linkedECNId) {
      const ecn = changes.find(c => c.id === workflow.linkedECNId)
      if (ecn) {
        setWorkflowECN(ecn)
        setShowApproveECNDialog(true)
      }
    }
  }

  const handleECRToECNConfirm = (data: {
    ecnResponsible: string
    dueDate: string
    notificationScope: string[]
    approvers: string[]
    remark: string
  }) => {
    if (!currentWorkflow || !workflowECR) return
    
    const newECN = convertECRToECN(currentWorkflow.id, workflowECR.id, {
      ecnResponsible: data.ecnResponsible,
      dueDate: data.dueDate,
      notificationScope: data.notificationScope,
    })
    
    if (newECN) {
      setSelectedChangeItem(newECN)
      setActiveMenu('ecn')
    }
    
    setShowECRToECNDialog(false)
    setWorkflowECR(null)
    setCurrentWorkflow(null)
  }

  const handleApproveECNConfirm = (data: {
    effectiveDate: string
    remark: string
  }) => {
    if (!currentWorkflow || !workflowECN) return
    
    approveECNAndReleaseBOM(currentWorkflow.id, {
      approver: 'admin',
      comment: data.remark || '审批通过',
      effectiveDate: data.effectiveDate,
    })
    
    setShowApproveECNDialog(false)
    setWorkflowECN(null)
    setCurrentWorkflow(null)
    
    // 切换到EBOM查看已发布的BOM
    if (currentWorkflow.linkedEBOMIds?.length > 0) {
      setActiveMenu('ebom')
      const updatedEBOM = ebomRecords.find(r => r.id === currentWorkflow.linkedEBOMIds[0])
      if (updatedEBOM) {
        setSelectedEBOMItem(updatedEBOM)
      }
    }
  }

  // 打开驳回对话框
  const handleOpenReject = (workflow: WorkflowInstance) => {
    setCurrentWorkflow(workflow)
    setShowRejectDialog(true)
  }

  // 处理驳回确认
  const handleRejectConfirm = (data: { approver: string; reason: string }) => {
    if (!currentWorkflow) return
    
    cancelWorkflow(currentWorkflow.id, data.reason)
    
    setShowRejectDialog(false)
    setCurrentWorkflow(null)
    setSelectedChangeItem(null)
    setSelectedEBOMItem(null)
  }

  // 问题管理操作
  const handleIssueSelectChange = (ids: string[]) => {
    setSelectedIds(ids)
    setSelectedCount(ids.length)
  }

  const handleCreateIssue = (data: {
    title: string
    description: string
    nature?: IssueNature
    customerBase?: string
    machineType?: string
    equipmentType?: string
    equipmentGeneration?: string
    issueCategory?: string
    location?: string
    reporter: string
    reporterDept: string
    reportDate?: string
    rootCause?: string
    improvementPlan?: string
    progress?: string
    source: IssueSource
    type: IssueType
    severity: IssueSeverity
    affectedProducts: string[]
    affectedParts: string[]
    dueDate: string
  }) => {
    const newIssue = addIssue({
      ...data,
      status: 'no_ecr' as IssueStatus,
      assignee: '',
      assigneeDept: '',
      reportDate: data.reportDate || new Date().toISOString().split('T')[0],
    })
    setShowCreateIssueDialog(false)
    setSelectedIssue(newIssue)
  }

  const handleIssueDelete = () => {
    if (selectedIds.length === 0) return
    selectedIds.forEach(id => deleteIssue(id))
    setSelectedIds([])
    setSelectedCount(0)
    setSelectedIssue(null)
  }

  const handleOpenConvertToECR = (issue: Issue) => {
    if (issue.linkedECRId) {
      alert('该问题单已关联ECR')
      return
    }
    setConvertIssue(issue)
    setShowConvertToECRDialog(true)
  }

  const handleConvertToECR = (data: {
    title: string
    description: string
    category: ChangeCategory
    priority: ChangePriority
    requestor: string
    department: string
    dueDate: string
  }) => {
    if (!convertIssue) return
    
    const result = convertToECR(convertIssue.id, data)
    if (result) {
      // 切换到ECR管理页面查看新创建的ECR
      setActiveMenu('ecr')
      const newECR = changes.find(c => c.id === result.ecrId)
      if (newECR) {
        setSelectedChangeItem(newECR)
      }
    }
    
    setShowConvertToECRDialog(false)
    setConvertIssue(null)
    // 更新选中的问题单以显示关联的ECR
    const updatedIssue = getIssueById(convertIssue.id)
    if (updatedIssue) {
      setSelectedIssue(updatedIssue)
    }
  }

  const handleIssueAssign = () => {
    if (selectedIds.length === 0) return
    // 简单实现：分配给默认责任人
    selectedIds.forEach(id => {
      assignIssue(id, '李工程师', '质量部', 'admin')
    })
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleIssueAnalyze = () => {
    if (selectedIds.length !== 1) return
    const issue = issues.find(i => i.id === selectedIds[0])
    if (issue) {
      setSelectedIssue(issue)
    }
  }

  const handleIssueApprove = () => {
    if (selectedIds.length !== 1) return
    updateIssueStatus(selectedIds[0], 'approved', 'admin', '审批通过')
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleIssueClose = () => {
    if (selectedIds.length !== 1) return
    closeIssue(selectedIds[0], 'admin', '确认问题已解决')
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleIssueReject = () => {
    if (selectedIds.length !== 1) return
    rejectIssue(selectedIds[0], 'admin', '非有效问题')
    setSelectedIds([])
    setSelectedCount(0)
  }

  // EBOM管理操作
  const handleEBOMSelectChange = (ids: string[]) => {
    setSelectedIds(ids)
    setSelectedCount(ids.length)
  }

  const handleCreateEBOM = (data: Omit<EBOMRecord, 'id' | 'createDate' | 'updateDate' | 'bomStatus' | 'checkoutStatus' | 'checkoutBy'>) => {
    // 新建 EBOM 记录，获取生成的 id
    const newRecord = addEBOMRecord(data)

    // 若填写了关联项目，将表格中已绑定该项目的所有 EBOM 挂载到新建 EBOM 下
    if (data.linkedProjectCode) {
      const linkedRecords = ebomRecords.filter(
        r => r.linkedProjectCode === data.linkedProjectCode && r.id !== newRecord.id
      )
      linkedRecords.forEach(r => {
        updateEBOMRecord(r.id, { parentEBOMId: newRecord.id })
      })
    }

    setShowCreateEBOMDialog(false)
  }

  const handleEBOMDelete = () => {
    if (selectedIds.length === 0) return
    batchDeleteEBOMRecords(selectedIds)
    setSelectedIds([])
    setSelectedCount(0)
    setSelectedEBOMItem(null)
  }

  const handleEBOMSubmit = () => {
    // 优先从 checkbox 选中的 id 查找，fallback 到行点击选中的 selectedEBOMItem
    let target: EBOMRecord | undefined
    if (selectedIds.length === 1) {
      target = ebomRecords.find(r => r.id === selectedIds[0])
    } else if (selectedIds.length === 0 && selectedEBOMItem) {
      target = ebomRecords.find(r => r.id === selectedEBOMItem.id)
    }
    if (target) {
      setSubmitItem(target)
      setShowSubmitDialog(true)
    }
  }

  const handleEBOMSubmitConfirm = (data: {
    generateECR: boolean
    ecrData?: {
      applicant: string
      designer: string
      ecnResponsible: string
      changeType: string
      changeReason: string
      urgency: string
    }
    diffItems: unknown[]
  }) => {
    if (submitItem) {
      // 获取关联的工作流，找到ECR编号
      const workflow = getWorkflowByEBOMId(submitItem.id)
      let linkedChangeNo = ''
      
      if (workflow && workflow.linkedECRId) {
        const ecr = changes.find(c => c.id === workflow.linkedECRId)
        if (ecr) {
          linkedChangeNo = ecr.changeNo
        }
      }
      
      // 提交BOM并关联变更单号
      submitBOM(submitItem.id, linkedChangeNo)
      
      // 如果有工作流，则更新选中的EBOM以显示流程
      if (workflow) {
        const updatedRecord = ebomRecords.find(r => r.id === submitItem.id)
        if (updatedRecord) {
          setSelectedEBOMItem({ ...updatedRecord, linkedChangeNo })
        }
      }
    }
    setShowSubmitDialog(false)
    setSubmitItem(null)
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleEBOMWithdrawRelease = () => {
    selectedIds.forEach(id => withdrawRelease(id))
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleEBOMCheckout = () => {
    selectedIds.forEach(id => checkoutBOM(id, 'admin'))
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleEBOMCheckin = () => {
    selectedIds.forEach(id => checkinBOM(id))
    setSelectedIds([])
    setSelectedCount(0)
  }

  const handleEBOMCancelCheckout = () => {
    selectedIds.forEach(id => cancelCheckout(id))
    setSelectedIds([])
    setSelectedCount(0)
  }

  return (
    <CertFlowProvider>
    <div className="h-screen flex flex-col bg-[#f0f2f5] overflow-hidden">
      <TopHeader onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
      
      <div className="flex flex-1 overflow-hidden">
        <Sidebar 
          collapsed={sidebarCollapsed} 
          activeMenu={activeMenu}
          onMenuSelect={setActiveMenu}
        />
        
        <main className="flex-1 flex flex-col overflow-hidden">
          <TabBar />
          
          {isEBOMModule ? (
            // EBOM管理模块
            <>
              <EBOMSearchBar onSearch={setEBOMFilters} />
              <EBOMActionToolbar
                selectedCount={selectedCount > 0 ? selectedCount : selectedEBOMItem ? 1 : 0}
                onAdd={() => setShowCreateEBOMDialog(true)}
                onEdit={() => {
                  if (selectedIds.length === 1) {
                    const item = ebomRecords.find(r => r.id === selectedIds[0])
                    if (item) setSelectedEBOMItem(item)
                  }
                }}
                onSubmit={handleEBOMSubmit}
                onCancelCheckout={handleEBOMCancelCheckout}
                onWithdrawRelease={handleEBOMWithdrawRelease}
                onLatestReleased={() => {
                  if (selectedIds.length === 1) {
                    const result = getLatestReleasedStructure(selectedIds[0])
                    if (result) setSelectedEBOMItem(result)
                  }
                }}
                onLatestReference={() => {
                  if (selectedIds.length === 1) {
                    const result = getLatestReferenceStructure(selectedIds[0])
                    if (result) setSelectedEBOMItem(result)
                  }
                }}
                onDelete={handleEBOMDelete}
                onCheckout={handleEBOMCheckout}
                onCheckin={handleEBOMCheckin}
                onViewProject={() => {}}
                onEditRemark={() => {}}
                onLongLeadTime={() => setShowLongLeadTimeDialog(true)}
              />
              <div className="flex flex-1 overflow-hidden">
                <EBOMDataTable
                  data={filteredEBOMData}
                  selectedIds={selectedIds}
                  onSelectChange={handleEBOMSelectChange}
                  onRowClick={setSelectedEBOMItem}
                  onOpen={(item) => setSelectedEBOMItem(item)}
                  onCheckout={(item) => checkoutBOM(item.id, 'admin')}
                  onViewProject={() => {}}
                  onEditRemark={() => {}}
                  onBindProject={(item) => {
                    setProjectBindTarget(item)
                    setShowProjectBindDialog(true)
                  }}
                />
                {selectedEBOMItem && (
                  <div 
                    className="flex flex-col w-[420px] border-l border-[#e8e8e8] shrink-0 relative z-10 overflow-hidden h-full"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <EBOMDetailPanel
                      item={selectedEBOMItem}
                      bomItems={getBOMItems(selectedEBOMItem.id)}
                      childEBOMRecords={ebomRecords.filter(r => r.parentEBOMId === selectedEBOMItem.id)}
                      getChildBOMItems={getBOMItems}
                      workflow={getWorkflowByEBOMId(selectedEBOMItem.id)}
                      onWorkflowNodeClick={(node) => {
                        if (node.refId) {
                          if (node.type === 'ecr' || node.type === 'ecn' || node.type === 'eco') {
                            const change = changes.find(c => c.id === node.refId)
                            if (change) handleViewRelatedChange(change)
                          }
                        }
                      }}
                      onApproveECR={() => {
                        const wf = getWorkflowByEBOMId(selectedEBOMItem.id)
                        if (wf) handleOpenECRToECN(wf)
                      }}
                      onApproveECN={() => {
                        const wf = getWorkflowByEBOMId(selectedEBOMItem.id)
                        if (wf) handleOpenApproveECN(wf)
                      }}
                      onReject={() => {
                        const wf = getWorkflowByEBOMId(selectedEBOMItem.id)
                        if (wf) handleOpenReject(wf)
                      }}
                      onClose={() => setSelectedEBOMItem(null)}
                      onEditBOMItem={() => {}}
                      onAddBOMItem={() => {
                        addBOMItem(selectedEBOMItem.id, {
                          parentId: selectedEBOMItem.id,
                          materialCode: '140' + Math.floor(Math.random() * 10000000),
                          materialName: '新子���-' + Date.now(),
                          quantity: 1,
                          unit: 'PCS',
                          specModel: '',
                          material: '',
                          surfaceTreatment: '',
                          remark: '',
                          level: 1,
                        })
                      }}
                      onDeleteBOMItem={(itemId) => removeBOMItem(selectedEBOMItem.id, itemId)}
                    />
                    

                  </div>
                )}
              </div>
            </>
          ) : isIssueModule ? (
            // 问题管理模块
            <>
              <IssueSearchBar onSearch={setIssueFilters} />
              <IssueActionToolbar
                selectedCount={selectedCount}
                onConvertToECR={() => {
                  if (selectedIds.length === 1) {
                    const issue = issues.find(i => i.id === selectedIds[0])
                    if (issue) handleOpenConvertToECR(issue)
                  }
                }}
                onApprove={handleIssueApprove}
                onClose={handleIssueClose}
                onReject={handleIssueReject}
              />
              <div className="flex flex-1 overflow-hidden relative">
                <IssueDataTable
                  data={filteredIssueData}
                  selectedIds={selectedIds}
                  onSelectChange={handleIssueSelectChange}
                  onViewDetail={setSelectedIssue}
                  onConvertToECR={handleOpenConvertToECR}
                  onAnalyze={setSelectedIssue}
                />
                {selectedIssue && (
                  <div className="absolute inset-0 z-10 bg-white flex flex-col overflow-hidden">
                    <IssueDetailPanel
                      issue={selectedIssue}
                      onClose={() => setSelectedIssue(null)}
                      onConvertToECR={handleOpenConvertToECR}
                    />
                  </div>
                )}
              </div>
            </>
          ) : isChangeModule ? (
            // 变更管理模块
            <>
              <ChangeSearchBar onSearch={setSearchQuery} filterType={currentChangeType} />
              <ChangeActionToolbar 
                selectedCount={selectedCount}
                currentType={currentChangeType}
                onNewChange={handleNewChange}
                onBatchDelete={handleBatchDelete}
                onBatchSubmit={handleBatchSubmit}
                onBatchConvert={(targetType) => {
                  const firstId = selectedIds[0]
                  const item = changes.find(c => c.id === firstId)
                  if (item) {
                    handleOpenConvert(item, targetType)
                  }
                }}
              />
              <div className="flex flex-1 overflow-hidden">
                <ChangeDataTable 
                  data={filteredChangeData}
                  searchQuery=""
                  filterType={currentChangeType}
                  selectedIds={selectedIds}
                  onSelectChange={handleSelectChange}
                  onViewDetail={(item) => {
                    setSelectedChangeItem(item)
                    setShowChangeDetailDialog(true)
                  }}
                  onConvert={handleOpenConvert}
                  onApproval={openApprovalDialog}
                />
                
              </div>
            </>
          ) : isStandardHoursModule ? (
            // 标准工时管理模块
            <StandardHoursPage />
          ) : isCertSampleImport ? (
            <SampleImportPage />
          ) : isCertSmallBatch ? (
            <SmallBatchPage />
          ) : isCertPPAP ? (
            <PPAPPage />
          ) : isCertSpecialApproval ? (
            <SpecialApprovalPage />
          ) : isSubstituteMaterial ? (
            <SubstituteMaterialPage />
          ) : isPreferRestrictMgmt ? (
            <PreferRestrictPage />
          ) : isSuperBOM ? (
            <SuperBOMPage />
          ) : isOrderBOM ? (
            <OrderBOMPage />
          ) : isStandardMetadata ? (
            <MetadataPage />
          ) : isLongLeadTime ? (
            <LongLeadTimePage />
          ) : isBOMPermission ? (
            <BomPermissionPage />
          ) : (
            // 物料管理模块
            <>
              <SearchBar onSearch={setSearchQuery} />
              <ActionToolbar />
              <DataTable data={mockMaterials} searchQuery={searchQuery} />
            </>
          )}

          {!isStandardHoursModule && !isAnyCertFlow && !isSubstituteMaterial && !isPreferRestrictMgmt && !isSuperBOM && !isOrderBOM && !isLongLeadTime && !isBOMPermission && !isStandardMetadata && (
          <Pagination
            total={totalItems}
            pageSize={pageSize}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
          )}
        </main>
      </div>

{/* 变更管理对话框 */}
      <CreateDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        defaultType={defaultChangeType}
        onCreate={handleCreateChange}
      />

      {/* ECR专用创建对话框 */}
      <CreateECRDialog
        open={showCreateECRDialog}
        onOpenChange={(open) => {
          setShowCreateECRDialog(open)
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
            baseName: r.baseName,
            machineType: r.machineType,
            machineCount: r.machineCount,
            position: r.position,
            module: r.module,
            materialCode: r.materialCode,
            changeType: r.changeType,
          })),
        } : undefined}
      />

      <ConvertDialog 
        open={showConvertDialog}
        onOpenChange={setShowConvertDialog}
        sourceItem={convertSourceItem}
        onConvert={handleConvert}
      />

      <ApprovalDialog 
        open={showApprovalDialog}
        onOpenChange={setShowApprovalDialog}
        item={approvalItem}
        action={approvalAction}
        onConfirm={handleApproval}
      />

      {/* EBOM管理对话框 */}
      <CreateEBOMDialog
        open={showCreateEBOMDialog}
        onOpenChange={setShowCreateEBOMDialog}
        onCreate={handleCreateEBOM}
      />

      {/* EBOM提交审批对话框 */}
      {submitItem && (
        <EBOMSubmitDialog
          open={showSubmitDialog}
          onClose={() => {
            setShowSubmitDialog(false)
            setSubmitItem(null)
          }}
          record={submitItem}
          bomItems={getBOMItems(submitItem.id)}
          onSubmit={handleEBOMSubmitConfirm}
        />
      )}

      {/* 长交期管理弹窗 */}
      <LongLeadTimeDialog
        open={showLongLeadTimeDialog}
        onOpenChange={setShowLongLeadTimeDialog}
      />

      {/* 项目绑定弹窗 */}
      <ProjectBindDialog
        open={showProjectBindDialog}
        onOpenChange={(open) => {
          setShowProjectBindDialog(open)
          if (!open) setProjectBindTarget(null)
        }}
        record={projectBindTarget}
        onBind={(recordId, projectCode, projectName) => {
          bindProject(recordId, projectCode, projectName)
          // 同步更新选中项的数据显示
          setProjectBindTarget(null)
        }}
        onUnbind={(recordId) => {
          unbindProject(recordId)
          setProjectBindTarget(null)
        }}
      />

      {/* 业务���程转换对话框 */}
      {workflowECR && currentWorkflow && (
        <ECRToECNDialog
          open={showECRToECNDialog}
          onClose={() => {
            setShowECRToECNDialog(false)
            setWorkflowECR(null)
          }}
          ecr={workflowECR}
          workflow={currentWorkflow}
          onConfirm={handleECRToECNConfirm}
        />
      )}

      {workflowECN && currentWorkflow && (
        <ApproveECNDialog
          open={showApproveECNDialog}
          onClose={() => {
            setShowApproveECNDialog(false)
            setWorkflowECN(null)
          }}
          ecn={workflowECN}
          workflow={currentWorkflow}
          onConfirm={handleApproveECNConfirm}
        />
      )}

      {/* 驳回对话框 */}
      {currentWorkflow && (
        <RejectDialog
          open={showRejectDialog}
          onClose={() => {
            setShowRejectDialog(false)
            setCurrentWorkflow(null)
          }}
          workflow={currentWorkflow}
          onConfirm={handleRejectConfirm}
        />
      )}

      {/* 变更详情弹窗 - ECR使用专用弹窗 */}
      {selectedChangeItem && selectedChangeItem.changeType === 'ECR' && (() => {
        const latestECR = changes.find(c => c.id === selectedChangeItem.id) ?? selectedChangeItem
        return (
          <ECRDetailDialog
            open={showChangeDetailDialog}
            item={latestECR}
            onClose={() => {
              setShowChangeDetailDialog(false)
              setSelectedChangeItem(null)
            }}
            onEdit={handleEditECRFromDetail}
          />
        )
      })()}

      {/* 变更详情弹窗 - ECN使用专用弹窗 */}
      {selectedChangeItem && selectedChangeItem.changeType === 'ECN' && (() => {
        const latestItem = changes.find(c => c.id === selectedChangeItem.id) ?? selectedChangeItem
        return (
          <ECNDetailDialog
            open={showChangeDetailDialog}
            item={latestItem}
            onClose={() => {
              setShowChangeDetailDialog(false)
              setSelectedChangeItem(null)
            }}
          />
        )
      })()}

      {/* 变更详情弹窗 - 其他类型使用通用弹窗 */}
      {selectedChangeItem && selectedChangeItem.changeType !== 'ECR' && selectedChangeItem.changeType !== 'ECN' && (() => {
        // 从 store 实时查到最新对象，确保 diffItems 等字段是最新的
        const latestItem = changes.find(c => c.id === selectedChangeItem.id) ?? selectedChangeItem
        return (
          <ChangeDetailDialog
            open={showChangeDetailDialog}
            item={latestItem}
            onClose={() => {
              setShowChangeDetailDialog(false)
              setSelectedChangeItem(null)
            }}
            onViewDetail={handleViewRelatedChange}
            onApproval={openApprovalDialog}
            affectedItems={affectedItems[latestItem.id] || []}
            approvalRecords={approvalRecords[latestItem.id] || []}
          />
        )
      })()}

      {/* 问题管理对话框 */}
      <CreateIssueDialog
        open={showCreateIssueDialog}
        onClose={() => setShowCreateIssueDialog(false)}
        onCreate={handleCreateIssue}
      />

      {convertIssue && (
        <ConvertToECRDialog
          open={showConvertToECRDialog}
          onClose={() => {
            setShowConvertToECRDialog(false)
            setConvertIssue(null)
          }}
          issue={convertIssue}
          onConvert={handleConvertToECR}
        />
      )}
    </div>
    </CertFlowProvider>
  )
}
