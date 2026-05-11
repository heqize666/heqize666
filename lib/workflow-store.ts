import { create } from 'zustand'
import { useChangeStore } from './change-store'
import { useEBOMStore } from './ebom-store'
import type { ChangeType, ChangeRequest, ChangePriority, ChangeCategory } from './change-types'
import type { EBOMRecord } from './ebom-types'

// ==================== 类型定义 ====================

// 业务流程类型
export type WorkflowType = 
  | 'standard_change'     // 标准变更流程: ECR -> ECN -> BOM发布
  | 'fast_track_change'   // 快速变更流程: ECR -> BOM发布 (跳过ECN)
  | 'emergency_change'    // 紧急变更流程: BOM直接发布
  | 'issue_driven'        // 问题驱动流程: 问题单 -> ECR -> ECN -> BOM发布

// 流程阶段
export type WorkflowPhase = 'issue_created' | 'ecr_draft' | 'ecr_review' | 'ecn_draft' | 'ecn_review' | 'bom_release' | 'completed' | 'cancelled'

// 流程节点状态
export type WorkflowNodeStatus = 'pending' | 'in_progress' | 'completed' | 'skipped' | 'rejected'

// 流程节点
export interface WorkflowNode {
  id: string
  type: 'issue' | 'ecr' | 'ecn' | 'ebom'
  name: string
  refId: string          // 关联的数据ID
  refNo: string          // 关联的单号
  status: WorkflowNodeStatus
  createDate: string
  completeDate?: string
  operator?: string
  remark?: string
}

// BOM差异项
export interface BOMDiffItem {
  id: string
  type: 'add' | 'delete' | 'modify'
  parentName: string
  partNo: string
  partName: string
  specModel: string
  material: string
  surfaceTreatment: string
  heatTreatment: string
  oldQty?: number
  newQty?: number
  numerator: number
  denominator: number
  affectedQty: number
  changeReason: string
  erpVersion: string
  revision: string
  engineerRemark: string
  purchaseStatus: string
  productionStatus: string
  beforeValue?: string
  afterValue?: string
}

// 业务流程实例
export interface WorkflowInstance {
  id: string
  workflowNo: string       // 流程编号
  workflowType: WorkflowType
  title: string
  description: string
  phase: WorkflowPhase
  status: 'active' | 'completed' | 'cancelled'
  nodes: WorkflowNode[]
  createDate: string
  updateDate: string
  creator: string
  
  // 关联EBOM（可以关联多个）
  linkedEBOMIds: string[]
  
  // 关联问题单
  linkedIssueId?: string
  
  // 关联变更单
  linkedECRId?: string
  linkedECNId?: string
  
  // 变更明细
  diffItems: BOMDiffItem[]
  
  // 元数据
  changeCategory?: ChangeCategory
  changePriority?: ChangePriority
  changeReason?: string
  dueDate?: string
  
  // ECN特有字段
  ecnResponsible?: string
  notificationScope?: string[]
  effectiveDate?: string
}

// 流程模板
export const workflowTemplates: Record<WorkflowType, {
  name: string
  description: string
  steps: { type: 'issue' | 'ecr' | 'ecn' | 'ebom'; name: string; required: boolean }[]
}> = {
  standard_change: {
    name: '标准变更流程',
    description: 'ECR变更请求 → ECN变更通知 → BOM发布',
    steps: [
      { type: 'ecr', name: '变更请求(ECR)', required: true },
      { type: 'ecn', name: '变更通知(ECN)', required: true },
      { type: 'ebom', name: 'BOM发布', required: true },
    ]
  },
  fast_track_change: {
    name: '快速变更流程',
    description: 'ECR变更请求 → BOM发布（跳过ECN）',
    steps: [
      { type: 'ecr', name: '变更请求(ECR)', required: true },
      { type: 'ebom', name: 'BOM发布', required: true },
    ]
  },
  emergency_change: {
    name: '紧急变更流程',
    description: 'BOM直接发布',
    steps: [
      { type: 'ebom', name: 'BOM发布', required: true },
    ]
  },
  issue_driven: {
    name: '问题驱动变更流程',
    description: '问题单 → ECR变更请求 → ECN变更通知 → BOM发布',
    steps: [
      { type: 'issue', name: '问题单', required: true },
      { type: 'ecr', name: '变更请求(ECR)', required: true },
      { type: 'ecn', name: '变更通知(ECN)', required: true },
      { type: 'ebom', name: 'BOM发布', required: true },
    ]
  },
}

// 生成流程编号
function generateWorkflowNo(type: WorkflowType, instances: WorkflowInstance[]): string {
  const year = new Date().getFullYear()
  const prefixMap: Record<WorkflowType, string> = {
    standard_change: 'WF-STD',
    fast_track_change: 'WF-FAST',
    emergency_change: 'WF-EMG',
    issue_driven: 'WF-ISS',
  }
  const prefix = prefixMap[type]
  const count = instances.filter(i => i.workflowType === type).length + 1
  return `${prefix}-${year}-${String(count).padStart(4, '0')}`
}

// 模拟数据
const mockWorkflowInstances: WorkflowInstance[] = [
  {
    id: 'wf-1',
    workflowNo: 'WF-STD-2024-0001',
    workflowType: 'standard_change',
    title: '汇流板材料升级变更',
    description: '因强度要求提升，将汇流板材料从AL6061升级为AL7075',
    phase: 'ecn_review',
    status: 'active',
    nodes: [
      { id: 'n1', type: 'ecr', name: '变更请求(ECR)', refId: '3', refNo: 'ECR-2024-0003', status: 'completed', createDate: '2024-01-14', completeDate: '2024-01-15', operator: '张工' },
      { id: 'n2', type: 'ecn', name: '变更通知(ECN)', refId: '1', refNo: 'ECN-2024-0001', status: 'in_progress', createDate: '2024-01-15', operator: '李经理' },
      { id: 'n3', type: 'ebom', name: 'BOM发布', refId: '', refNo: '', status: 'pending', createDate: '' },
    ],
    createDate: '2024-01-14',
    updateDate: '2024-01-15',
    creator: '张工',
    linkedEBOMIds: ['1', '2'],
    linkedECRId: '3',
    linkedECNId: '1',
    diffItems: [
      {
        id: 'd1',
        type: 'modify',
        parentName: '汇流板总成',
        partNo: '1302002375',
        partName: '汇流板',
        specModel: '200x150x3',
        material: 'AL 7075',
        surfaceTreatment: '阳极氧化',
        heatTreatment: 'T6',
        numerator: 1,
        denominator: 1,
        affectedQty: 50,
        changeReason: '材料升级提升强度',
        erpVersion: 'V1.0',
        revision: 'V01',
        engineerRemark: '需要更新工艺参数',
        purchaseStatus: '需重新采购',
        productionStatus: '在制品需评估',
        beforeValue: 'AL 6061',
        afterValue: 'AL 7075',
      },
      {
        id: 'd2',
        type: 'add',
        parentName: '汇流板总成',
        partNo: '1302002398',
        partName: '加强筋',
        specModel: '50x10x2',
        material: 'AL 7075',
        surfaceTreatment: '阳极氧化',
        heatTreatment: 'T6',
        numerator: 2,
        denominator: 1,
        affectedQty: 100,
        changeReason: '新增加强筋以提升整体强度',
        erpVersion: 'V1.0',
        revision: 'V01',
        engineerRemark: '配合汇流板材料升级使用',
        purchaseStatus: '需新建采购',
        productionStatus: '待生产',
        beforeValue: '',
        afterValue: '',
      },
      {
        id: 'd3',
        type: 'delete',
        parentName: '汇流板总成',
        partNo: '1302002356',
        partName: '垫片',
        specModel: 'M6x12x1.5',
        material: '不锈钢304',
        surfaceTreatment: '本色',
        heatTreatment: '无',
        numerator: 4,
        denominator: 1,
        affectedQty: 200,
        changeReason: '新设计不再需要此垫片',
        erpVersion: 'V1.0',
        revision: 'V01',
        engineerRemark: '请通知采购停止采购此物料',
        purchaseStatus: '停止采购',
        productionStatus: '库存消耗',
        beforeValue: '',
        afterValue: '',
      }
    ],
    changeCategory: 'material_change',
    changePriority: 'high',
    changeReason: '客户要求提升产品强度',
    dueDate: '2024-02-15',
    ecnResponsible: '李经理',
    notificationScope: ['研发部', '采购部', '生产部', '质量部'],
  },
]

// ==================== Store定义 ====================

export interface WorkflowStore {
  // 数据
  instances: WorkflowInstance[]
  
  // 创建流程
  createWorkflow: (data: {
    workflowType: WorkflowType
    title: string
    description: string
    creator: string
    linkedEBOMIds?: string[]
    issueId?: string
    diffItems?: BOMDiffItem[]
    changeCategory?: ChangeCategory
    changePriority?: ChangePriority
    changeReason?: string
    dueDate?: string
  }) => WorkflowInstance
  
  // 流程操作
  updateWorkflow: (id: string, data: Partial<WorkflowInstance>) => void
  cancelWorkflow: (id: string, reason: string) => void
  
  // === 核心流程推进方法 ===
  
  // 1. 创建ECR（流程第一步）
  createECRForWorkflow: (workflowId: string, ecrData: {
    title: string
    description: string
    requestor: string
    department: string
    reviewer?: string
  }) => ChangeRequest | null
  
  // 2. ECR审批通过 -> 生成ECN
  approveECRAndCreateECN: (workflowId: string, approvalData: {
    approver: string
    comment: string
    ecnResponsible: string
    notificationScope: string[]
    dueDate: string
  }) => ChangeRequest | null
  
  // 3. ECN审批通过 -> 发布BOM
  approveECNAndReleaseBOM: (workflowId: string, approvalData: {
    approver: string
    comment: string
    effectiveDate: string
  }) => void
  
  // 驳回操作
  rejectCurrentPhase: (workflowId: string, rejectData: {
    approver: string
    reason: string
  }) => void
  
  // 差异项管理
  addDiffItem: (workflowId: string, item: Omit<BOMDiffItem, 'id'>) => void
  updateDiffItem: (workflowId: string, itemId: string, data: Partial<BOMDiffItem>) => void
  removeDiffItem: (workflowId: string, itemId: string) => void
  
  // 查询方法
  getWorkflowByEBOMId: (ebomId: string) => WorkflowInstance | undefined
  getWorkflowByChangeId: (changeId: string, changeType: ChangeType) => WorkflowInstance | undefined
  getWorkflowById: (id: string) => WorkflowInstance | undefined
  getActiveWorkflows: () => WorkflowInstance[]
  
  // 别名方法（用于兼容性）
  linkECR: (workflowId: string, ecrId: string) => void
  linkECN: (workflowId: string, ecnId: string) => void
  convertECRToECN: (workflowId: string, ecrId: string, data: { ecnResponsible: string; dueDate: string; notificationScope: string[] }) => ChangeRequest | null
  approveECNAndReleaseBOMCompat: (workflowId: string, ecnId: string, effectiveDate: string) => void
}

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  instances: [...mockWorkflowInstances],
  
  // 创建流程
  createWorkflow: (data) => {
    const { instances } = get()
    const template = workflowTemplates[data.workflowType]
    const now = new Date().toISOString().split('T')[0]
    
    // 确定初始阶段
    let initialPhase: WorkflowPhase = 'ecr_draft'
    if (data.workflowType === 'emergency_change') {
      initialPhase = 'eco_implement'
    } else if (data.workflowType === 'issue_driven') {
      initialPhase = 'ecr_draft' // 问题单已完成，从ECR开始
    }
    
    const newInstance: WorkflowInstance = {
      id: `wf-${Date.now()}`,
      workflowNo: generateWorkflowNo(data.workflowType, instances),
      workflowType: data.workflowType,
      title: data.title,
      description: data.description,
      phase: initialPhase,
      status: 'active',
      nodes: template.steps.map((step, index) => {
        // 问题驱动流程：问题单节点已完成
        if (data.workflowType === 'issue_driven' && step.type === 'issue' && data.issueId) {
          return {
            id: `n-${Date.now()}-${index}`,
            type: step.type,
            name: step.name,
            refId: data.issueId,
            refNo: '', // 会在关联时设置
            status: 'completed' as WorkflowNodeStatus,
            createDate: now,
            completeDate: now,
          }
        }
        // ECR节点在问题驱动流程中是第二个节点，应该是in_progress
        const isFirstActiveNode = data.workflowType === 'issue_driven' 
          ? (step.type === 'ecr' && index === 1)
          : (index === 0)
        return {
          id: `n-${Date.now()}-${index}`,
          type: step.type,
          name: step.name,
          refId: '',
          refNo: '',
          status: isFirstActiveNode ? 'in_progress' : 'pending',
          createDate: isFirstActiveNode ? now : '',
        }
      }),
      createDate: now,
      updateDate: now,
      creator: data.creator,
      linkedEBOMIds: data.linkedEBOMIds || [],
      linkedIssueId: data.issueId,
      diffItems: data.diffItems || [],
      changeCategory: data.changeCategory,
      changePriority: data.changePriority,
      changeReason: data.changeReason,
      dueDate: data.dueDate,
    }
    
    set({ instances: [...instances, newInstance] })
    return newInstance
  },
  
  // 更新流程
  updateWorkflow: (id, data) => {
    set({
      instances: get().instances.map(i => i.id === id ? { 
        ...i, 
        ...data, 
        updateDate: new Date().toISOString().split('T')[0] 
      } : i)
    })
  },
  
  // 取消流程
  cancelWorkflow: (id, reason) => {
    const instance = get().instances.find(i => i.id === id)
    if (!instance) return
    
    const now = new Date().toISOString().split('T')[0]
    const updatedNodes = instance.nodes.map(node => ({
      ...node,
      status: node.status === 'in_progress' ? 'rejected' as WorkflowNodeStatus : node.status,
      remark: node.status === 'in_progress' ? reason : node.remark,
    }))
    
    set({
      instances: get().instances.map(i => i.id === id ? {
        ...i,
        status: 'cancelled',
        phase: 'cancelled',
        nodes: updatedNodes,
        updateDate: now,
      } : i)
    })
  },
  
  // 1. 创建ECR
  createECRForWorkflow: (workflowId, ecrData) => {
    const instance = get().instances.find(i => i.id === workflowId)
    if (!instance || instance.linkedECRId) return null
    
    const changeStore = useChangeStore.getState()
    const ebomStore = useEBOMStore.getState()
    
    // 获取关联的EBOM信息
    const linkedEBOMs = instance.linkedEBOMIds
      .map(id => ebomStore.records.find(r => r.id === id))
      .filter(Boolean) as EBOMRecord[]
    
    const affectedParts = linkedEBOMs.map(e => e.materialCode)
    
    // 创建ECR
    const ecr = changeStore.addChange({
      changeType: 'ECR',
      title: ecrData.title || instance.title,
      description: ecrData.description || instance.description,
      category: instance.changeCategory || 'design_change',
      priority: instance.changePriority || 'medium',
      dueDate: instance.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      affectedParts,
      requestor: ecrData.requestor,
      department: ecrData.department,
      reviewer: ecrData.reviewer || '',
      approver: '',
      implementor: '',
    })
    
    // 更新工作流
    const now = new Date().toISOString().split('T')[0]
    const updatedNodes = instance.nodes.map(node => {
      if (node.type === 'ecr') {
        return { ...node, refId: ecr.id, refNo: ecr.changeNo, status: 'in_progress' as WorkflowNodeStatus, createDate: now }
      }
      return node
    })
    
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        linkedECRId: ecr.id,
        phase: 'ecr_review',
        nodes: updatedNodes,
        updateDate: now,
      } : i)
    })
    
    return ecr
  },
  
  // 2. ECR审批通过 -> 生成ECN
  approveECRAndCreateECN: (workflowId, approvalData) => {
    const instance = get().instances.find(i => i.id === workflowId)
    if (!instance || !instance.linkedECRId) return null
    
    const changeStore = useChangeStore.getState()
    const ecr = changeStore.changes.find(c => c.id === instance.linkedECRId)
    if (!ecr) return null
    
    // 审批ECR
    changeStore.approveChange(instance.linkedECRId, approvalData.comment, approvalData.approver)
    
    // 创建ECN
    const ecn = changeStore.addChange({
      changeType: 'ECN',
      title: `[ECN] ${ecr.title}`,
      description: `${ecr.description}\n\n通知范围: ${approvalData.notificationScope.join(', ')}`,
      category: ecr.category,
      priority: ecr.priority,
      dueDate: approvalData.dueDate,
      affectedParts: ecr.affectedParts,
      requestor: ecr.requestor,
      department: ecr.department,
      reviewer: approvalData.ecnResponsible,
      approver: '',
      implementor: '',
    })
    
    // 添加关联关系
    changeStore.addRelation({
      sourceNo: ecr.changeNo,
      sourceType: 'ECR',
      targetNo: ecn.changeNo,
      targetType: 'ECN',
      relationType: 'converted_to'
    })
    
    // 复制影响项
    const ecrItems = changeStore.affectedItems[ecr.id]
    if (ecrItems) {
      ecrItems.forEach(item => {
        changeStore.addAffectedItem(ecn.id, {
          partNo: item.partNo,
          partName: item.partName,
          revision: item.revision,
          changeContent: item.changeContent,
          beforeValue: item.beforeValue,
          afterValue: item.afterValue,
        })
      })
    }
    
    // 从diffItems同步影响项
    instance.diffItems.forEach(item => {
      changeStore.addAffectedItem(ecn.id, {
        partNo: item.partNo,
        partName: item.partName,
        revision: item.revision,
        changeContent: item.changeReason,
        beforeValue: item.beforeValue || '',
        afterValue: item.afterValue || '',
      })
    })
    
    // 更新工作流
    const now = new Date().toISOString().split('T')[0]
    const updatedNodes = instance.nodes.map(node => {
      if (node.type === 'ecr') {
        return { ...node, status: 'completed' as WorkflowNodeStatus, completeDate: now, operator: approvalData.approver }
      }
      if (node.type === 'ecn') {
        return { ...node, refId: ecn.id, refNo: ecn.changeNo, status: 'in_progress' as WorkflowNodeStatus, createDate: now }
      }
      return node
    })
    
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        linkedECNId: ecn.id,
        phase: 'ecn_review',
        nodes: updatedNodes,
        ecnResponsible: approvalData.ecnResponsible,
        notificationScope: approvalData.notificationScope,
        updateDate: now,
      } : i)
    })
    
    return ecn
  },
  
  // 3. ECN审批通过 -> 发布BOM
  approveECNAndReleaseBOM: (workflowId, approvalData) => {
    const instance = get().instances.find(i => i.id === workflowId)
    if (!instance || !instance.linkedECNId) return
    
    const changeStore = useChangeStore.getState()
    const ebomStore = useEBOMStore.getState()
    const ecn = changeStore.changes.find(c => c.id === instance.linkedECNId)
    if (!ecn) return
    
    // 审批并关闭ECN
    changeStore.approveChange(instance.linkedECNId, approvalData.comment, approvalData.approver)
    changeStore.closeChange(instance.linkedECNId)
    
    // 发布所有关联的EBOM
    instance.linkedEBOMIds.forEach(ebomId => {
      ebomStore.releaseBOM(ebomId)
    })
    
    // 更新工作流
    const now = new Date().toISOString().split('T')[0]
    const updatedNodes = instance.nodes.map(node => {
      if (node.type === 'ecn') {
        return { ...node, status: 'completed' as WorkflowNodeStatus, completeDate: now, operator: approvalData.approver }
      }
      if (node.type === 'ebom') {
        return { 
          ...node, 
          refId: instance.linkedEBOMIds.join(','),
          refNo: instance.linkedEBOMIds.map(id => ebomStore.records.find(r => r.id === id)?.materialCode).join(', '),
          status: 'completed' as WorkflowNodeStatus, 
          createDate: now, 
          completeDate: now, 
          operator: approvalData.approver 
        }
      }
      return node
    })
    
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        status: 'completed',
        phase: 'completed',
        nodes: updatedNodes,
        effectiveDate: approvalData.effectiveDate,
        updateDate: now,
      } : i)
    })
  },
  
  // 驳回当前阶段
  rejectCurrentPhase: (workflowId, rejectData) => {
    const instance = get().instances.find(i => i.id === workflowId)
    if (!instance) return
    
    const changeStore = useChangeStore.getState()
    const now = new Date().toISOString().split('T')[0]
    
    // 根据当前阶段驳回对应的变更单
    if (instance.phase === 'ecr_review' && instance.linkedECRId) {
      changeStore.rejectChange(instance.linkedECRId, rejectData.reason, rejectData.approver)
    } else if (instance.phase === 'ecn_review' && instance.linkedECNId) {
      changeStore.rejectChange(instance.linkedECNId, rejectData.reason, rejectData.approver)
    }
    
    // 更新当前节点为驳回状态
    const updatedNodes = instance.nodes.map(node => {
      if (node.status === 'in_progress') {
        return { ...node, status: 'rejected' as WorkflowNodeStatus, completeDate: now, operator: rejectData.approver, remark: rejectData.reason }
      }
      return node
    })
    
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        status: 'cancelled',
        phase: 'cancelled',
        nodes: updatedNodes,
        updateDate: now,
      } : i)
    })
  },
  
  // 添加差异项
  addDiffItem: (workflowId, item) => {
    const instance = get().instances.find(i => i.id === workflowId)
    if (!instance) return
    
    const newItem: BOMDiffItem = {
      ...item,
      id: `diff-${Date.now()}`
    }
    
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        diffItems: [...i.diffItems, newItem],
        updateDate: new Date().toISOString().split('T')[0],
      } : i)
    })
  },
  
  // 更新差异项
  updateDiffItem: (workflowId, itemId, data) => {
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        diffItems: i.diffItems.map(d => d.id === itemId ? { ...d, ...data } : d),
        updateDate: new Date().toISOString().split('T')[0],
      } : i)
    })
  },
  
  // 删除差异项
  removeDiffItem: (workflowId, itemId) => {
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        diffItems: i.diffItems.filter(d => d.id !== itemId),
        updateDate: new Date().toISOString().split('T')[0],
      } : i)
    })
  },
  
  // 通过EBOM ID查询流程
  getWorkflowByEBOMId: (ebomId) => {
    return get().instances.find(i => i.linkedEBOMIds.includes(ebomId) && i.status === 'active')
  },
  
  // 通过变更单ID查询流程
  getWorkflowByChangeId: (changeId, changeType) => {
    const { instances } = get()
    switch (changeType) {
      case 'ECR':
        return instances.find(i => i.linkedECRId === changeId)
      case 'ECN':
        return instances.find(i => i.linkedECNId === changeId)
      case 'ECO':
        return instances.find(i => i.linkedECOId === changeId)
      default:
        return undefined
    }
  },
  
  // 通过ID查询流程
  getWorkflowById: (id) => {
    return get().instances.find(i => i.id === id)
  },
  
  // 获取所有活动流程
  getActiveWorkflows: () => {
    return get().instances.filter(i => i.status === 'active')
  },
  
  // === 别名方法（用于兼容性）===
  
  linkECR: (workflowId, ecrId) => {
    const instance = get().instances.find(i => i.id === workflowId)
    if (!instance) return
    
    const changeStore = useChangeStore.getState()
    const ecr = changeStore.changes.find(c => c.id === ecrId)
    if (!ecr) return
    
    const now = new Date().toISOString().split('T')[0]
    const updatedNodes = instance.nodes.map(node => {
      if (node.type === 'ecr') {
        return { ...node, refId: ecrId, refNo: ecr.changeNo, status: 'in_progress' as WorkflowNodeStatus, createDate: now }
      }
      return node
    })
    
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        linkedECRId: ecrId,
        phase: 'ecr_review' as WorkflowPhase,
        nodes: updatedNodes,
        updateDate: now,
      } : i)
    })
  },
  
  linkECN: (workflowId, ecnId) => {
    const instance = get().instances.find(i => i.id === workflowId)
    if (!instance) return
    
    const changeStore = useChangeStore.getState()
    const ecn = changeStore.changes.find(c => c.id === ecnId)
    if (!ecn) return
    
    const now = new Date().toISOString().split('T')[0]
    const updatedNodes = instance.nodes.map(node => {
      if (node.type === 'ecn') {
        return { ...node, refId: ecnId, refNo: ecn.changeNo, status: 'in_progress' as WorkflowNodeStatus, createDate: now }
      }
      return node
    })
    
    set({
      instances: get().instances.map(i => i.id === workflowId ? {
        ...i,
        linkedECNId: ecnId,
        nodes: updatedNodes,
        updateDate: now,
      } : i)
    })
  },
  
  // 转换ECR到ECN（兼容旧接口）
  convertECRToECN: (workflowId, ecrId, data) => {
    return get().approveECRAndCreateECN(workflowId, {
      approver: 'admin',
      comment: '审批通过',
      ecnResponsible: data.ecnResponsible,
      notificationScope: data.notificationScope,
      dueDate: data.dueDate,
    })
  },
  
  // ECN审批通过并发布BOM（兼容旧接口）
  approveECNAndReleaseBOMCompat: (workflowId, ecnId, effectiveDate) => {
    return get().approveECNAndReleaseBOM(workflowId, {
      approver: 'admin',
      comment: '审批通过',
      effectiveDate,
    })
  },
}))
