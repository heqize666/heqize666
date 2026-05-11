import { create } from 'zustand'
import { 
  type EBOMRecord, 
  type EBOMStatus, 
  type BOMItem,
  type CheckoutStatus,
  mockEBOMRecords,
  mockBOMItems
} from './ebom-types'

// 生成物料编码
function generateMaterialCode(): string {
  const prefix = '140' + Math.floor(Math.random() * 10)
  const suffix = String(Math.floor(Math.random() * 1000000)).padStart(6, '0')
  return prefix + suffix
}

export interface EBOMStore {
  // 数据
  records: EBOMRecord[]
  bomItems: Map<string, BOMItem[]>  // recordId -> items
  
  // 基本操作
  addRecord: (data: Omit<EBOMRecord, 'id' | 'createDate' | 'updateDate' | 'bomStatus' | 'checkoutStatus' | 'checkoutBy'>) => EBOMRecord
  updateRecord: (id: string, data: Partial<EBOMRecord>) => void
  deleteRecord: (id: string) => void
  batchDeleteRecords: (ids: string[]) => void
  
  // BOM状态操作
  submitBOM: (id: string, linkedChangeNo?: string) => void           // 提交BOM（支持关联变更单）
  approveBOM: (id: string) => void          // 审批通过
  rejectBOM: (id: string) => void           // 驳回
  releaseBOM: (id: string) => void          // 发布
  withdrawRelease: (id: string) => void     // 撤回发布
  
  // 检出/检入操作
  checkoutBOM: (id: string, user: string) => void     // 检出
  checkinBOM: (id: string) => void                    // 检入
  cancelCheckout: (id: string) => void                // 撤销检出
  
  // BOM子项操作
  addBOMItem: (recordId: string, item: Omit<BOMItem, 'id'>) => void
  updateBOMItem: (recordId: string, itemId: string, data: Partial<BOMItem>) => void
  removeBOMItem: (recordId: string, itemId: string) => void
  getBOMItems: (recordId: string) => BOMItem[]
  
  // 项目绑定
  bindProject: (recordId: string, projectCode: string, projectName: string) => void
  unbindProject: (recordId: string) => void

  // 其他操作
  getLatestReleasedStructure: (id: string) => EBOMRecord | null
  getLatestReferenceStructure: (id: string) => EBOMRecord | null
}

export const useEBOMStore = create<EBOMStore>((set, get) => ({
  // 初始化数据
  records: [...mockEBOMRecords],
  bomItems: new Map([
    ['1', mockBOMItems],
  ]),
  
  // 新增记录
  addRecord: (data) => {
    const { records } = get()
    
    const newRecord: EBOMRecord = {
      ...data,
      id: String(Date.now()),
      materialCode: data.materialCode || generateMaterialCode(),
      bomStatus: 'created',
      checkoutStatus: 'checked-in',
      checkoutBy: '',
      createDate: new Date().toISOString().split('T')[0],
      updateDate: new Date().toISOString().split('T')[0],
    }
    
    set({ records: [newRecord, ...records] })
    return newRecord
  },
  
  // 更新记录
  updateRecord: (id, data) => {
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        ...data,
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 删除记录
  deleteRecord: (id) => {
    set({
      records: get().records.filter(r => r.id !== id)
    })
    // 同时删除BOM子项
    get().bomItems.delete(id)
  },
  
  // 批量删除
  batchDeleteRecords: (ids) => {
    set({
      records: get().records.filter(r => !ids.includes(r.id))
    })
    ids.forEach(id => get().bomItems.delete(id))
  },
  
  // 提交BOM（支持关联变更单）
  submitBOM: (id, linkedChangeNo?: string) => {
    const { records } = get()
    const record = records.find(r => r.id === id)
    if (!record) return
    
    set({
      records: records.map(r => r.id === id ? { 
        ...r, 
        bomStatus: 'pending' as EBOMStatus,
        linkedChangeNo: linkedChangeNo || r.linkedChangeNo,
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 审批通过（可以直接发布或者继续流程）
  approveBOM: (id) => {
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        bomStatus: 'released' as EBOMStatus,
        isEffective: true,
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 驳回
  rejectBOM: (id) => {
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        bomStatus: 'rejected' as EBOMStatus,
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 发布
  releaseBOM: (id) => {
    const record = get().records.find(r => r.id === id)
    if (!record) return
    
    // 更新过程版本
    const currentVersion = parseFloat(record.processVersion.replace('V', '')) || 0
    const newVersion = `V${(currentVersion + 0.1).toFixed(1)}`
    
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        bomStatus: 'released' as EBOMStatus,
        isEffective: true,
        processVersion: newVersion,
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 撤回发布
  withdrawRelease: (id) => {
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        bomStatus: 'created' as EBOMStatus,
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 检出
  checkoutBOM: (id, user) => {
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        checkoutStatus: 'checked-out' as CheckoutStatus,
        checkoutBy: user,
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 检入
  checkinBOM: (id) => {
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        checkoutStatus: 'checked-in' as CheckoutStatus,
        checkoutBy: '',
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 撤销检出
  cancelCheckout: (id) => {
    set({
      records: get().records.map(r => r.id === id ? { 
        ...r, 
        checkoutStatus: 'checked-in' as CheckoutStatus,
        checkoutBy: '',
        updateDate: new Date().toISOString().split('T')[0]
      } : r)
    })
  },
  
  // 添加BOM子项
  addBOMItem: (recordId, item) => {
    const items = get().bomItems.get(recordId) || []
    const newItem: BOMItem = {
      ...item,
      id: String(Date.now())
    }
    get().bomItems.set(recordId, [...items, newItem])
    set({}) // 触发更新
  },
  
  // 更新BOM子项
  updateBOMItem: (recordId, itemId, data) => {
    const items = get().bomItems.get(recordId) || []
    get().bomItems.set(recordId, items.map(i => i.id === itemId ? { ...i, ...data } : i))
    set({}) // 触发更新
  },
  
  // 移除BOM子项
  removeBOMItem: (recordId, itemId) => {
    const items = get().bomItems.get(recordId) || []
    get().bomItems.set(recordId, items.filter(i => i.id !== itemId))
    set({}) // 触发更新
  },
  
  // 获取BOM子项
  getBOMItems: (recordId) => {
    return get().bomItems.get(recordId) || []
  },
  
  // 项目绑定
  bindProject: (recordId, projectCode, projectName) => {
    set(state => ({
      records: state.records.map(r =>
        r.id === recordId
          ? { ...r, linkedProjectCode: projectCode, linkedProjectName: projectName }
          : r
      )
    }))
  },
  unbindProject: (recordId) => {
    set(state => ({
      records: state.records.map(r =>
        r.id === recordId
          ? { ...r, linkedProjectCode: undefined, linkedProjectName: undefined }
          : r
      )
    }))
  },

  // 获取最新发布结构
  getLatestReleasedStructure: (id) => {
    const record = get().records.find(r => r.id === id)
    if (!record) return null
    
    // 查找相同物料编码的已发布版本
    const releasedRecords = get().records.filter(
      r => r.materialCode === record.materialCode && r.bomStatus === 'released'
    ).sort((a, b) => new Date(b.updateDate).getTime() - new Date(a.updateDate).getTime())
    
    return releasedRecords[0] || null
  },
  
  // 获取最新引用结构
  getLatestReferenceStructure: (id) => {
    const record = get().records.find(r => r.id === id)
    if (!record) return null
    
    // 返回最新版本（不论状态）
    const allVersions = get().records.filter(
      r => r.materialCode === record.materialCode
    ).sort((a, b) => new Date(b.updateDate).getTime() - new Date(a.updateDate).getTime())
    
    return allVersions[0] || null
  },
}))
