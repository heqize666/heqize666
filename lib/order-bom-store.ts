import { create } from "zustand"
import type { OrderBOMRecord, OrderBOMStatus, FeatureSelection, OrderBOMItem } from "./order-bom-types"
import { MOCK_ORDER_BOMS } from "./order-bom-types"

function genId() {
  return `obom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}
function genOrderBomNo() {
  const year = new Date().getFullYear()
  const seq = String(Date.now()).slice(-5)
  return `OBOM-${year}-${seq}`
}
function today() {
  return new Date().toISOString().split("T")[0]
}

interface OrderBOMStore {
  records: OrderBOMRecord[]

  addRecord: (data: Omit<OrderBOMRecord, "id" | "orderBomNo" | "createdAt">) => OrderBOMRecord
  updateRecord: (id: string, data: Partial<OrderBOMRecord>) => void
  deleteRecord: (id: string) => void
  batchDeleteRecords: (ids: string[]) => void

  submitForApproval: (id: string) => void
  approveRecord: (id: string, approver: string) => void
  rejectRecord: (id: string) => void
  publishRecord: (id: string) => void
  voidRecord: (id: string) => void
}

export const useOrderBOMStore = create<OrderBOMStore>((set, get) => ({
  records: MOCK_ORDER_BOMS,

  addRecord: (data) => {
    const newRecord: OrderBOMRecord = {
      ...data,
      id: genId(),
      orderBomNo: genOrderBomNo(),
      createdAt: today(),
    }
    set(s => ({ records: [newRecord, ...s.records] }))
    return newRecord
  },

  updateRecord: (id, data) => {
    set(s => ({
      records: s.records.map(r => r.id === id ? { ...r, ...data } : r),
    }))
  },

  deleteRecord: (id) => {
    set(s => ({ records: s.records.filter(r => r.id !== id) }))
  },

  batchDeleteRecords: (ids) => {
    set(s => ({ records: s.records.filter(r => !ids.includes(r.id)) }))
  },

  submitForApproval: (id) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "审批中" as OrderBOMStatus } : r
      ),
    }))
  },

  approveRecord: (id, approver) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id
          ? { ...r, status: "审批中" as OrderBOMStatus, approvedBy: approver, approvedAt: today() }
          : r
      ),
    }))
  },

  rejectRecord: (id) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "草稿" as OrderBOMStatus } : r
      ),
    }))
  },

  publishRecord: (id) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "已发布" as OrderBOMStatus } : r
      ),
    }))
  },

  voidRecord: (id) => {
    set(s => ({
      records: s.records.map(r =>
        r.id === id ? { ...r, status: "已作废" as OrderBOMStatus } : r
      ),
    }))
  },
}))
