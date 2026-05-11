"use client"

import React, { createContext, useContext, useState, useCallback } from "react"
import type { SampleImportRecord } from "./sample-import-page"
import type { SmallBatchRecord } from "./small-batch-page"
import type { PPAPRecord } from "./ppap-page"
import type { SpecialApprovalRecord } from "./special-approval-page"

// ── 流程推进事件 ──────────────────────────────────────────────────
// 每条记录上挂一个可选的 sourceId / sourceStage 字段，用于追溯来源

export type CertStage = "sample" | "smallBatch" | "ppap" | "specialApproval"

const today = () => new Date().toISOString().split("T")[0]
const genSerial = (prefix: string) =>
  `${prefix}-${today().replace(/-/g, "")}-${String(Math.floor(Math.random() * 9000) + 1000)}`

// ── 初始 Mock 数据 ────────────────────────────────────────────────

const INIT_SAMPLES: SampleImportRecord[] = [
  {
    id: "s1",
    serialNo: "TEST-20260408-0018",
    title: "02_新物料导入样品测试申请单-王星星-2026-04-08",
    applicant: "王星星",
    applyDate: "2026-04-08",
    company: "拉普拉斯集团",
    purchaseReason: "测试",
    deliveryAddress: "测试公司001",
    contactPerson: "张三",
    contactPhone: "12345678901",
    rdEngineer: "李四",
    purchaseEngineer: "王五",
    mcEngineer: "赵六",
    status: "已完成",
  },
  {
    id: "s2",
    serialNo: "TEST-20260320-0012",
    title: "03_硅钢片样品导入申请单-陈明-2026-03-20",
    applicant: "陈明",
    applyDate: "2026-03-20",
    company: "拉普拉斯集团",
    purchaseReason: "新品验证",
    deliveryAddress: "测试基地002",
    contactPerson: "李七",
    contactPhone: "13812345678",
    rdEngineer: "张工",
    purchaseEngineer: "刘采",
    mcEngineer: "周MC",
    status: "审核中",
  },
]

const INIT_SMALL_BATCHES: SmallBatchRecord[] = [
  {
    id: "sb1",
    serialNo: "TEST-20260408-0019",
    title: "02_新物料导入小批测试申请单-王星星-2026-04-08",
    applicant: "王星星",
    applyDate: "2026-04-08",
    company: "拉普拉斯集团",
    rdEngineer: "李四",
    purchaseEngineer: "王五",
    mcEngineer: "赵六",
    purchaseReason: "测试",
    deliveryAddress: "测试公司001",
    contactPerson: "张三",
    status: "已完成",
    sourceId: "s1",        // 来自样品 s1，已完成样品阶段
    sourceStage: "sample",
  } as SmallBatchRecord & { sourceId?: string; sourceStage?: string },
]

const INIT_PPAP: PPAPRecord[] = [
  {
    id: "p1",
    serialNo: "TEST-20260408-0020",
    title: "02_新物料导入PPAP测试申请单-王星星-2026-04-08",
    applicant: "王星星",
    applyDate: "2026-04-08",
    company: "拉普拉斯集团",
    purchaseReason: "测试",
    deliveryAddress: "测试公司001",
    contactPerson: "张三",
    status: "审核中",
    sourceId: "sb1",
    sourceStage: "smallBatch",
  } as PPAPRecord & { sourceId?: string; sourceStage?: string },
]

const INIT_SPECIAL: SpecialApprovalRecord[] = [
  {
    id: "sp1",
    serialNo: "TEST-20260408-0021",
    title: "02_新物料特批申请单-王星星-2026-04-08",
    applicant: "王星星",
    applyDate: "2026-04-08",
    company: "拉普拉斯集团",
    specialReason: "测试",
    riskLevel: "高风险",
    rdEngineer: "李四",
    purchaseEngineer: "王五",
    riskConclusion: "同意特批",
    status: "审核中",
  },
]

// ── Context 类型 ──────────────────────────────────────────────────

interface CertFlowStore {
  samples: SampleImportRecord[]
  smallBatches: SmallBatchRecord[]
  ppapRecords: PPAPRecord[]
  specialApprovals: SpecialApprovalRecord[]

  setSamples: React.Dispatch<React.SetStateAction<SampleImportRecord[]>>
  setSmallBatches: React.Dispatch<React.SetStateAction<SmallBatchRecord[]>>
  setPpapRecords: React.Dispatch<React.SetStateAction<PPAPRecord[]>>
  setSpecialApprovals: React.Dispatch<React.SetStateAction<SpecialApprovalRecord[]>>

  /**
   * 审核通过后将当前记录推进到下一阶段，自动在目标阶段列表中创建草稿。
   * @param sourceStage 当前阶段
   * @param sourceId    来源记录 id
   * @param baseInfo    从当前记录提取的基础字段
   */
  promoteRecord: (
    sourceStage: CertStage,
    sourceId: string,
    baseInfo: {
      applicant: string
      company: string
      rdEngineer?: string
      purchaseEngineer?: string
      mcEngineer?: string
      deliveryAddress?: string
      contactPerson?: string
      purchaseReason?: string
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      materials?: any[]
    }
  ) => { promoted: boolean; targetStage: CertStage | null; newId: string | null }

  /** 检查某条记录是否已推进到下一阶段（避免重复推进） */
  isPromoted: (sourceStage: CertStage, sourceId: string) => boolean
}

const CertFlowContext = createContext<CertFlowStore | null>(null)

export function CertFlowProvider({ children }: { children: React.ReactNode }) {
  const [samples, setSamples] = useState<SampleImportRecord[]>(INIT_SAMPLES)
  const [smallBatches, setSmallBatches] = useState<SmallBatchRecord[]>(INIT_SMALL_BATCHES as SmallBatchRecord[])
  const [ppapRecords, setPpapRecords] = useState<PPAPRecord[]>(INIT_PPAP as PPAPRecord[])
  const [specialApprovals, setSpecialApprovals] = useState<SpecialApprovalRecord[]>(INIT_SPECIAL)

  const isPromoted = useCallback((sourceStage: CertStage, sourceId: string): boolean => {
    if (sourceStage === "sample") {
      return smallBatches.some((r: any) => r.sourceId === sourceId && r.sourceStage === "sample")
    }
    if (sourceStage === "smallBatch") {
      return ppapRecords.some((r: any) => r.sourceId === sourceId && r.sourceStage === "smallBatch")
    }
    if (sourceStage === "ppap") {
      return specialApprovals.some((r: any) => r.sourceId === sourceId && r.sourceStage === "ppap")
    }
    return false
  }, [smallBatches, ppapRecords, specialApprovals])

  const promoteRecord = useCallback((
    sourceStage: CertStage,
    sourceId: string,
    baseInfo: {
      applicant: string
      company: string
      rdEngineer?: string
      purchaseEngineer?: string
      mcEngineer?: string
      deliveryAddress?: string
      contactPerson?: string
      purchaseReason?: string
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      materials?: any[]
    }
  ) => {
    // 防止重复推进
    if (isPromoted(sourceStage, sourceId)) {
      return { promoted: false, targetStage: null, newId: null }
    }

    const newId = Date.now().toString()
    const todayStr = today()

    if (sourceStage === "sample") {
      const serial = genSerial("XP")
      const newRecord: SmallBatchRecord = {
        id: newId,
        serialNo: serial,
        title: `新物料小批导入申请单-${baseInfo.applicant}-${todayStr}`,
        applicant: baseInfo.applicant,
        applyDate: todayStr,
        company: baseInfo.company,
        rdEngineer: baseInfo.rdEngineer ?? "",
        purchaseEngineer: baseInfo.purchaseEngineer ?? "",
        mcEngineer: baseInfo.mcEngineer ?? "",
        purchaseReason: baseInfo.purchaseReason ?? "",
        deliveryAddress: baseInfo.deliveryAddress ?? "",
        contactPerson: baseInfo.contactPerson ?? "",
        status: "草稿",
        sourceId,
        sourceStage: "sample",
        materials: baseInfo.materials ?? [],
      }
      setSmallBatches(prev => [newRecord, ...prev])
      return { promoted: true, targetStage: "smallBatch" as CertStage, newId }
    }

    if (sourceStage === "smallBatch") {
      const serial = genSerial("PP")
      const newRecord: PPAPRecord & { sourceId: string; sourceStage: string } = {
        id: newId,
        serialNo: serial,
        title: `新物料PPAP申请单-${baseInfo.applicant}-${todayStr}`,
        applicant: baseInfo.applicant,
        applyDate: todayStr,
        company: baseInfo.company,
        purchaseReason: baseInfo.purchaseReason ?? "",
        deliveryAddress: baseInfo.deliveryAddress ?? "",
        contactPerson: baseInfo.contactPerson ?? "",
        status: "草稿",
        sourceId,
        sourceStage: "smallBatch",
      }
      setPpapRecords(prev => [newRecord as PPAPRecord, ...prev])
      return { promoted: true, targetStage: "ppap" as CertStage, newId }
    }

    if (sourceStage === "ppap") {
      const serial = genSerial("SP")
      const newRecord: SpecialApprovalRecord & { sourceId: string; sourceStage: string } = {
        id: newId,
        serialNo: serial,
        title: `新物料特批申请单-${baseInfo.applicant}-${todayStr}`,
        applicant: baseInfo.applicant,
        applyDate: todayStr,
        company: baseInfo.company,
        specialReason: "",
        riskLevel: "低风险",
        rdEngineer: baseInfo.rdEngineer ?? "",
        purchaseEngineer: baseInfo.purchaseEngineer ?? "",
        riskConclusion: "",
        status: "草稿",
        sourceId,
        sourceStage: "ppap",
      }
      setSpecialApprovals(prev => [newRecord as SpecialApprovalRecord, ...prev])
      return { promoted: true, targetStage: "specialApproval" as CertStage, newId }
    }

    return { promoted: false, targetStage: null, newId: null }
  }, [isPromoted])

  return (
    <CertFlowContext.Provider value={{
      samples, setSamples,
      smallBatches, setSmallBatches,
      ppapRecords, setPpapRecords,
      specialApprovals, setSpecialApprovals,
      promoteRecord,
      isPromoted,
    }}>
      {children}
    </CertFlowContext.Provider>
  )
}

export function useCertFlow() {
  const ctx = useContext(CertFlowContext)
  if (!ctx) throw new Error("useCertFlow must be used within CertFlowProvider")
  return ctx
}

// 阶段名称映射，用于 UI 提示
export const STAGE_LABEL: Record<CertStage, string> = {
  sample: "样品导入流程",
  smallBatch: "小批导入流程",
  ppap: "PPAP",
  specialApproval: "特批流程",
}

export const NEXT_STAGE: Record<CertStage, CertStage | null> = {
  sample: "smallBatch",
  smallBatch: "ppap",
  ppap: "specialApproval",
  specialApproval: null,
}
