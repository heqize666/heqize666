import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { 
  type ChangeRequest, 
  type ChangeType, 
  type ChangeStatus,
  type ChangeCategory,
  type ChangePriority,
  type AffectedItem,
  type ApprovalRecord,
  type ChangeRelation,
  mockChangeRequests,
  mockAffectedItems,
  mockApprovalRecords,
  mockChangeRelations,
  workflowStepsByType
} from './change-types'

// 生成变更单号
function generateChangeNo(type: ChangeType, existingChanges: ChangeRequest[]): string {
  const year = new Date().getFullYear()
  const prefix = type
  const existingOfType = existingChanges.filter(c => c.changeType === type)
  const nextNum = existingOfType.length + 1
  return `${prefix}-${year}-${String(nextNum).padStart(4, '0')}`
}

// 获取初始进度和步骤
function getInitialStepInfo(type: ChangeType): { currentStep: string; progress: number } {
  const steps = workflowStepsByType[type]
  return {
    currentStep: steps[0].name,
    progress: Math.floor(100 / steps.length / 2)
  }
}

// 获取下一步骤信息
function getNextStepInfo(type: ChangeType, currentStep: string): { currentStep: string; progress: number } | null {
  const steps = workflowStepsByType[type]
  const currentIndex = steps.findIndex(s => s.name === currentStep)
  if (currentIndex === -1 || currentIndex >= steps.length - 1) return null
  
  const nextIndex = currentIndex + 1
  const progressPerStep = 100 / steps.length
  return {
    currentStep: steps[nextIndex].name,
    progress: Math.floor(progressPerStep * (nextIndex + 0.5))
  }
}

export interface ChangeStore {
  // 数据
  changes: ChangeRequest[]
  affectedItems: Map<string, AffectedItem[]>  // changeId -> items
  approvalRecords: Map<string, ApprovalRecord[]>  // changeId -> records
  relations: ChangeRelation[]
  
  // 操作
  addChange: (data: Omit<ChangeRequest, 'id' | 'changeNo' | 'status' | 'currentStep' | 'progress' | 'createDate'>) => ChangeRequest
  updateChange: (id: string, data: Partial<ChangeRequest>) => void
  deleteChange: (id: string) => void
  batchDeleteChanges: (ids: string[]) => void
  
  // 流程操作
  submitChange: (id: string) => void
  approveChange: (id: string, comment: string, approver: string) => void
  rejectChange: (id: string, comment: string, approver: string) => void
  returnChange: (id: string, comment: string, approver: string) => void
  implementChange: (id: string) => void
  closeChange: (id: string) => void
  
  // 转换操作
  convertChange: (sourceId: string, targetType: ChangeType, data: Partial<ChangeRequest>) => ChangeRequest
  
  // 影响项操作
  addAffectedItem: (changeId: string, item: Omit<AffectedItem, 'id'>) => void
  removeAffectedItem: (changeId: string, itemId: string) => void
  updateAffectedItem: (changeId: string, itemId: string, data: Partial<AffectedItem>) => void
  
  // 关联操作
  addRelation: (relation: Omit<ChangeRelation, 'id' | 'createDate'>) => void
  getRelatedChanges: (changeNo: string) => ChangeRelation[]
}

export const useChangeStore = create<ChangeStore>()(
  persist(
    (set, get) => ({
  // 初始化数据
  changes: [...mockChangeRequests],
  affectedItems: new Map([
    ['1', mockAffectedItems],
    ['2', mockAffectedItems.slice(0, 1)],
  ]),
  approvalRecords: new Map([
    ['1', mockApprovalRecords],
    ['2', mockApprovalRecords.slice(0, 2)],
  ]),
  relations: [...mockChangeRelations],
  
  // 新增变更单
  addChange: (data) => {
    const { changes } = get()
    const changeNo = generateChangeNo(data.changeType, changes)
    const stepInfo = getInitialStepInfo(data.changeType)
    
    const newChange: ChangeRequest = {
      ...data,
      id: String(Date.now()),
      changeNo,
      status: 'draft',
      currentStep: stepInfo.currentStep,
      progress: stepInfo.progress,
      createDate: new Date().toISOString().split('T')[0],
    }
    
    set({ changes: [...changes, newChange] })
    return newChange
  },
  
  // 更新变更单
  updateChange: (id, data) => {
    set({
      changes: get().changes.map(c => c.id === id ? { ...c, ...data } : c)
    })
  },
  
  // 删除变更单
  deleteChange: (id) => {
    set({
      changes: get().changes.filter(c => c.id !== id)
    })
  },
  
  // 批量删除
  batchDeleteChanges: (ids) => {
    set({
      changes: get().changes.filter(c => !ids.includes(c.id))
    })
  },
  
  // 提交变更单
  submitChange: (id) => {
    const change = get().changes.find(c => c.id === id)
    if (!change) return
    
    const nextStep = getNextStepInfo(change.changeType, change.currentStep)
    
    set({
      changes: get().changes.map(c => c.id === id ? { 
        ...c, 
        status: 'reviewing' as ChangeStatus,
        currentStep: nextStep?.currentStep || c.currentStep,
        progress: nextStep?.progress || c.progress
      } : c)
    })
    
    // 添加审批记录
    const records = get().approvalRecords.get(id) || []
    const newRecord: ApprovalRecord = {
      id: String(Date.now()),
      step: '提交申请',
      approver: change.requestor,
      action: 'approve',
      comment: '提交变更申请',
      date: new Date().toLocaleString('zh-CN')
    }
    get().approvalRecords.set(id, [...records, newRecord])
  },
  
  // 审批通过
  approveChange: (id, comment, approver) => {
    const change = get().changes.find(c => c.id === id)
    if (!change) return
    
    const nextStep = getNextStepInfo(change.changeType, change.currentStep)
    const steps = workflowStepsByType[change.changeType]
    const isLastStep = steps[steps.length - 1].name === change.currentStep
    
    set({
      changes: get().changes.map(c => c.id === id ? { 
        ...c, 
        status: isLastStep ? 'approved' as ChangeStatus : c.status,
        currentStep: nextStep?.currentStep || '已批准',
        progress: isLastStep ? 100 : (nextStep?.progress || c.progress)
      } : c)
    })
    
    const records = get().approvalRecords.get(id) || []
    const newRecord: ApprovalRecord = {
      id: String(Date.now()),
      step: change.currentStep,
      approver,
      action: 'approve',
      comment,
      date: new Date().toLocaleString('zh-CN')
    }
    get().approvalRecords.set(id, [...records, newRecord])
  },
  
  // 驳回
  rejectChange: (id, comment, approver) => {
    const change = get().changes.find(c => c.id === id)
    if (!change) return
    
    set({
      changes: get().changes.map(c => c.id === id ? { 
        ...c, 
        status: 'rejected' as ChangeStatus,
        currentStep: '已驳回',
        progress: 0
      } : c)
    })
    
    const records = get().approvalRecords.get(id) || []
    const newRecord: ApprovalRecord = {
      id: String(Date.now()),
      step: change.currentStep,
      approver,
      action: 'reject',
      comment,
      date: new Date().toLocaleString('zh-CN')
    }
    get().approvalRecords.set(id, [...records, newRecord])
  },
  
  // 退回
  returnChange: (id, comment, approver) => {
    const change = get().changes.find(c => c.id === id)
    if (!change) return
    
    const steps = workflowStepsByType[change.changeType]
    const currentIndex = steps.findIndex(s => s.name === change.currentStep)
    const prevIndex = Math.max(0, currentIndex - 1)
    const progressPerStep = 100 / steps.length
    
    set({
      changes: get().changes.map(c => c.id === id ? { 
        ...c, 
        status: 'pending' as ChangeStatus,
        currentStep: steps[prevIndex].name,
        progress: Math.floor(progressPerStep * (prevIndex + 0.5))
      } : c)
    })
    
    const records = get().approvalRecords.get(id) || []
    const newRecord: ApprovalRecord = {
      id: String(Date.now()),
      step: change.currentStep,
      approver,
      action: 'return',
      comment,
      date: new Date().toLocaleString('zh-CN')
    }
    get().approvalRecords.set(id, [...records, newRecord])
  },
  
  // 实施
  implementChange: (id) => {
    set({
      changes: get().changes.map(c => c.id === id ? { 
        ...c, 
        status: 'implemented' as ChangeStatus,
        currentStep: '实施中',
        progress: 90
      } : c)
    })
  },
  
  // 关闭
  closeChange: (id) => {
    set({
      changes: get().changes.map(c => c.id === id ? { 
        ...c, 
        status: 'closed' as ChangeStatus,
        currentStep: '已关闭',
        progress: 100
      } : c)
    })
  },
  
  // 转换变更单
  convertChange: (sourceId, targetType, data) => {
    const source = get().changes.find(c => c.id === sourceId)
    if (!source) throw new Error('Source change not found')
    
    const stepInfo = getInitialStepInfo(targetType)
    const newChange = get().addChange({
      changeType: targetType,
      title: data.title || `[转换] ${source.title}`,
      description: data.description || source.description,
      category: data.category || source.category,
      priority: data.priority || source.priority,
      dueDate: data.dueDate || source.dueDate,
      affectedParts: data.affectedParts || source.affectedParts,
      requestor: source.requestor,
      department: source.department,
      reviewer: '',
      approver: '',
      implementor: '',
    })
    
    // 更新源变更单状态
    set({
      changes: get().changes.map(c => c.id === sourceId ? { 
        ...c, 
        status: 'closed' as ChangeStatus,
        currentStep: '已转换'
      } : c)
    })
    
    // 添加关联关系
    get().addRelation({
      sourceNo: source.changeNo,
      sourceType: source.changeType,
      targetNo: newChange.changeNo,
      targetType: targetType,
      relationType: 'converted_to'
    })
    
    // 复制影响项
    const sourceItems = get().affectedItems.get(sourceId)
    if (sourceItems) {
      const newItems = sourceItems.map(item => ({
        ...item,
        id: String(Date.now()) + Math.random()
      }))
      get().affectedItems.set(newChange.id, newItems)
    }
    
    return newChange
  },
  
  // 添加影响项
  addAffectedItem: (changeId, item) => {
    const items = get().affectedItems.get(changeId) || []
    const newItem: AffectedItem = {
      ...item,
      id: String(Date.now())
    }
    get().affectedItems.set(changeId, [...items, newItem])
    set({}) // 触发更新
  },
  
  // 移除影响项
  removeAffectedItem: (changeId, itemId) => {
    const items = get().affectedItems.get(changeId) || []
    get().affectedItems.set(changeId, items.filter(i => i.id !== itemId))
    set({}) // 触发更新
  },
  
  // 更新影响项
  updateAffectedItem: (changeId, itemId, data) => {
    const items = get().affectedItems.get(changeId) || []
    get().affectedItems.set(changeId, items.map(i => i.id === itemId ? { ...i, ...data } : i))
    set({}) // 触发更新
  },
  
  // 添加关联
  addRelation: (relation) => {
    const newRelation: ChangeRelation = {
      ...relation,
      id: String(Date.now()),
      createDate: new Date().toISOString().split('T')[0]
    }
    set({ relations: [...get().relations, newRelation] })
  },
  
  // 获取关联变更单
  getRelatedChanges: (changeNo) => {
    return get().relations.filter(r => r.sourceNo === changeNo || r.targetNo === changeNo)
  },
    }),
    {
      name: 'change-store',
      storage: createJSONStorage(() => localStorage),
      // 只持久化 changes 和 relations；Map 类型需手动转换
      partialize: (state) => ({
        changes: state.changes,
        relations: state.relations,
        // 将 Map 序列化为数组以便 JSON 存储
        affectedItemsEntries: Array.from(state.affectedItems.entries()),
        approvalRecordsEntries: Array.from(state.approvalRecords.entries()),
      }) as unknown as ChangeStore,
      // 从存储恢复时将普通对象还原为 Map
      merge: (persisted: unknown, current) => {
        const p = persisted as {
          changes?: ChangeRequest[]
          relations?: ChangeRelation[]
          affectedItemsEntries?: [string, AffectedItem[]][]
          approvalRecordsEntries?: [string, ApprovalRecord[]][]
        }
        return {
          ...current,
          changes: p.changes ?? current.changes,
          relations: p.relations ?? current.relations,
          affectedItems: p.affectedItemsEntries
            ? new Map(p.affectedItemsEntries)
            : current.affectedItems,
          approvalRecords: p.approvalRecordsEntries
            ? new Map(p.approvalRecordsEntries)
            : current.approvalRecords,
        }
      },
    }
  )
)
