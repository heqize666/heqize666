import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export interface StandardHoursRecord {
  id: string
  machineType: string    // 机型
  generation: string     // 代次
  pipeDiameter: string   // 管径
  cabinetCount: number   // 柜体数
  pipeCount: number      // 管数
  process: string        // 工艺
  standardHours: number  // 标准工时（分钟）
  approvalStatus: ApprovalStatus  // 审批状态
  createdAt: string      // 创建时间
  updatedAt: string      // 更新时间
  remark?: string        // 备注
}

export interface StandardHoursFilters {
  machineType: string
  process: string
  generation: string
}

interface StandardHoursStore {
  records: StandardHoursRecord[]
  addRecord: (data: Omit<StandardHoursRecord, 'id' | 'createdAt' | 'updatedAt'>) => StandardHoursRecord
  updateRecord: (id: string, data: Partial<Omit<StandardHoursRecord, 'id' | 'createdAt'>>) => void
  deleteRecords: (ids: string[]) => void
  approveRecord: (id: string) => void
  rejectRecord: (id: string) => void
}

const mockRecords: StandardHoursRecord[] = [
  {
    id: '1',
    machineType: '测试机型01xg',
    generation: '代次11111',
    pipeDiameter: '1',
    cabinetCount: 1,
    pipeCount: 1111,
    process: '加工',
    standardHours: 1211,
    approvalStatus: 'pending',
    createdAt: '2026-04-02T16:12:00.000+0800',
    updatedAt: '2026-04-02T16:12:00.000+0800',
  },
  {
    id: '2',
    machineType: '测试机型002',
    generation: '代次1111',
    pipeDiameter: '121',
    cabinetCount: 121,
    pipeCount: 12,
    process: '喷漆',
    standardHours: 222,
    approvalStatus: 'approved',
    createdAt: '2026-04-02T17:49:00.000+0800',
    updatedAt: '2026-04-02T17:49:00.000+0800',
  },
  {
    id: '3',
    machineType: '121',
    generation: '11',
    pipeDiameter: '21',
    cabinetCount: 111,
    pipeCount: 11,
    process: '11111',
    standardHours: 123,
    approvalStatus: 'pending',
    createdAt: '2026-04-03T17:29:28.000+0800',
    updatedAt: '2026-04-03T17:29:28.000+0800',
  },
]

export const useStandardHoursStore = create<StandardHoursStore>()(
  persist(
    (set, get) => ({
      records: [...mockRecords],

      addRecord: (data) => {
        const newRecord: StandardHoursRecord = {
          ...data,
          id: String(Date.now()),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        set({ records: [...get().records, newRecord] })
        return newRecord
      },

      updateRecord: (id, data) => {
        set({
          records: get().records.map(r =>
            r.id === id ? { ...r, ...data, updatedAt: new Date().toISOString() } : r
          ),
        })
      },

      deleteRecords: (ids) => {
        set({ records: get().records.filter(r => !ids.includes(r.id)) })
      },

      approveRecord: (id) => {
        get().updateRecord(id, { approvalStatus: 'approved' })
      },

      rejectRecord: (id) => {
        get().updateRecord(id, { approvalStatus: 'rejected' })
      },
    }),
    {
      name: 'standard-hours-store',
      storage: createJSONStorage(() => localStorage),
    }
  )
)

export const approvalStatusMap: Record<ApprovalStatus, { label: string; color: string; bgColor: string }> = {
  pending:  { label: '未审批', color: '#8c6d00', bgColor: '#fffbe6' },
  approved: { label: '已审批', color: '#135200', bgColor: '#f6ffed' },
  rejected: { label: '已驳回', color: '#a8071a', bgColor: '#fff1f0' },
}
