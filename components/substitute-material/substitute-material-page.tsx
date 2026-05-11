"use client"

import { useState, useMemo } from "react"
import { Plus, Search, Trash2, RefreshCw, Download, FileText, ChevronLeft, ChevronRight, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SubstituteMaterialFormDialog } from "./substitute-material-form"
import { SubstituteHistoryDialog } from "./substitute-history-dialog"

export type SubstituteStatus = "草稿" | "审核中" | "已完成" | "已驳回"
export type SubType = "1" | "2" // 1=全局替代 2=项目替代
export type DataStatus = "A" | "I" | "D" // A=激活 I=失效 D=作废

// ── 主表：ZMM_MAT_SUBST 每条为一个"原料 ↔ 多替代料"替代关系 ──
export interface SubstituteSubItem {
  id: string
  matnrSub: string      // 替代物料编码
  subName: string       // 替代物料名称（展示用）
  subSpec: string       // 规格型号
  subBrand: string      // 品牌
  subUnit: string       // 单位
  subQty: string        // 用量
}

export interface SubstituteRecord {
  id: string
  // 基础维度
  orgId: string         // ORGID 组织编码
  werks: string         // WERKS 工厂
  matnrOri: string      // MATNR_ORI 主物料编码
  oriName: string       // 主物料名称（展示用）
  oriSpec: string       // 规格型号
  oriUnit: string       // 单位
  oriQty: string        // 用量
  pspid: string         // PSPID 项目WBS（空=全局替代）
  // 替代信息
  subType: SubType      // SUB_TYPE 1=全局 2=项目
  vdatu: string         // VDATU 生效日期
  bdatu: string         // BDATU 失效日期
  dataStatus: DataStatus // DATA_STATUS
  subVer: string        // SUB_VER 版本号
  // 替代料列表（一对多）
  subItems: SubstituteSubItem[]
  // 流程
  status: SubstituteStatus
  // 创建/修改
  creator: string
  createDate: string
  modifier: string
  modifyDate: string
  substituteReason: string
}

// ── 历史变更记录：ZMM_MAT_SUBST_HIST ──
export interface SubstituteHistRecord {
  id: string
  chgId: string         // CHG_ID 变更流水
  orgId: string
  werks: string
  matnrOri: string
  pspid: string
  matnrSub: string      // 变更的替代料编码
  fieldName: string     // FIELD_NAME 被修改字段
  fieldLabel: string    // 字段中文名（展示）
  valueOld: string      // VALUE_OLD 修改前
  valueNew: string      // VALUE_NEW 修改后
  chgType: "新增" | "修改" | "停用"  // CHG_TYPE
  chgRemark: string     // CHG_REMARK 变更原因
  chgUser: string       // CHG_USER
  chgTime: string       // CHG_TIME
}

// ── Mock 数据 ──────────────────────────────────────────────────────

const genSub = (code: string, name: string, spec = "", brand = "", unit = "件", qty = "1"): SubstituteSubItem => ({
  id: `sub-${code}-${Date.now()}-${Math.random()}`,
  matnrSub: code, subName: name, subSpec: spec, subBrand: brand, subUnit: unit, subQty: qty,
})

export const MOCK_RECORDS: SubstituteRecord[] = [
  {
    id: "1",
    orgId: "1000", werks: "1001", matnrOri: "MAT-001001", oriName: "电阻 100Ω",
    oriSpec: "0402 100Ω 1%", oriUnit: "个", oriQty: "1",
    pspid: "", subType: "1", vdatu: "2026-01-01", bdatu: "9999-12-31",
    dataStatus: "A", subVer: "V1.2",
    subItems: [
      genSub("MAT-002001", "电阻 100Ω 国产", "0402 100Ω 1%", "风华", "个", "1"),
      genSub("MAT-002002", "电阻 100Ω 进口", "0402 100Ω 0.5%", "村田", "个", "1"),
    ],
    status: "已完成", creator: "王星星", createDate: "2026-01-05",
    modifier: "李四", modifyDate: "2026-03-15", substituteReason: "供应商停产，寻找替代品",
  },
  {
    id: "2",
    orgId: "1000", werks: "1001", matnrOri: "MAT-001002", oriName: "电容 10μF",
    oriSpec: "0805 10μF 10V X5R", oriUnit: "个", oriQty: "2",
    pspid: "PRJ-2026-001", subType: "2", vdatu: "2026-02-01", bdatu: "2026-12-31",
    dataStatus: "A", subVer: "V1.0",
    subItems: [
      genSub("MAT-003001", "电容 10μF 国产", "0805 10μF 10V", "三星", "个", "2"),
    ],
    status: "审核中", creator: "陈明", createDate: "2026-02-10",
    modifier: "", modifyDate: "", substituteReason: "采购降本",
  },
  {
    id: "3",
    orgId: "1000", werks: "1002", matnrOri: "MAT-001003", oriName: "MCU STM32F103",
    oriSpec: "LQFP48", oriUnit: "片", oriQty: "1",
    pspid: "", subType: "1", vdatu: "2025-06-01", bdatu: "9999-12-31",
    dataStatus: "I", subVer: "V2.1",
    subItems: [
      genSub("MAT-004001", "MCU GD32F103", "LQFP48", "兆易创新", "片", "1"),
      genSub("MAT-004002", "MCU MM32F103", "LQFP48", "灵动微", "片", "1"),
      genSub("MAT-004003", "MCU APM32F103", "LQFP48", "极海半导体", "片", "1"),
    ],
    status: "已完成", creator: "刘工", createDate: "2025-06-05",
    modifier: "赵工", modifyDate: "2026-01-20", substituteReason: "MCU全球短缺，储备多个国产替代",
  },
]

export const MOCK_HIST: SubstituteHistRecord[] = [
  {
    id: "h2", chgId: "CHG-20260315-001", orgId: "1000", werks: "1001",
    matnrOri: "MAT-001001", pspid: "", matnrSub: "MAT-002002",
    fieldName: "MATNR_SUB", fieldLabel: "替代物料编码",
    valueOld: "", valueNew: "MAT-002002",
    chgType: "新增", chgRemark: "增加进口替代料选项", chgUser: "李四", chgTime: "2026-03-15 10:23",
  },
  {
    id: "h3", chgId: "CHG-20260120-002", orgId: "1000", werks: "1002",
    matnrOri: "MAT-001003", pspid: "", matnrSub: "MAT-004003",
    fieldName: "MATNR_SUB", fieldLabel: "替代物料编码",
    valueOld: "", valueNew: "MAT-004003",
    chgType: "新增", chgRemark: "新增极海半导体替代料", chgUser: "赵工", chgTime: "2026-01-20 14:05",
  },
  {
    id: "h4", chgId: "CHG-20260120-002", orgId: "1000", werks: "1002",
    matnrOri: "MAT-001003", pspid: "", matnrSub: "MAT-004001",
    fieldName: "SUB_VER", fieldLabel: "版本号",
    valueOld: "V2.0", valueNew: "V2.1",
    chgType: "修改", chgRemark: "版本升级", chgUser: "赵工", chgTime: "2026-01-20 14:05",
  },
]

// ── 常量 ──────────────────────────────────────────────────────────

const STATUS_COLOR: Record<SubstituteStatus, string> = {
  草稿: "bg-[#f5f5f5] text-[#8c8c8c]",
  审核中: "bg-[#e6f4ff] text-[#1677ff]",
  已完成: "bg-[#f6ffed] text-[#52c41a]",
  已驳回: "bg-[#fff1f0] text-[#ff4d4f]",
}

const DATA_STATUS_COLOR: Record<DataStatus, string> = {
  A: "bg-[#f6ffed] text-[#52c41a]",
  I: "bg-[#fff7e6] text-[#fa8c16]",
  D: "bg-[#f5f5f5] text-[#8c8c8c]",
}
const DATA_STATUS_LABEL: Record<DataStatus, string> = { A: "激活", I: "失效", D: "作废" }

const SUB_TYPE_LABEL: Record<SubType, string> = { "1": "全局替代", "2": "项目替代" }

// ── 主页面 ────────────────────────────────────────────────────────

export function SubstituteMaterialPage() {
  const [records, setRecords] = useState<SubstituteRecord[]>(MOCK_RECORDS)
  const [histRecords] = useState<SubstituteHistRecord[]>(MOCK_HIST)
  const [formOpen, setFormOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<SubstituteRecord | null>(null)
  const [histDialogOpen, setHistDialogOpen] = useState(false)
  const [histInitialMatnr, setHistInitialMatnr] = useState<string | undefined>(undefined)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [searchText, setSearchText] = useState("")
  const [filterStatus, setFilterStatus] = useState<SubstituteStatus | "all">("all")
  const [filterType, setFilterType] = useState<SubType | "all">("all")
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 20

  const filtered = useMemo(() => records.filter(r => {
    const kw = searchText.toLowerCase()
    const matchKw = !kw || r.matnrOri.toLowerCase().includes(kw) || r.oriName.includes(kw) ||
      r.subItems.some(s => s.matnrSub.toLowerCase().includes(kw) || s.subName.includes(kw))
    const matchStatus = filterStatus === "all" || r.status === filterStatus
    const matchType = filterType === "all" || r.subType === filterType
    return matchKw && matchStatus && matchType
  }), [records, searchText, filterStatus, filterType])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const paged = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const allSelected = paged.length > 0 && paged.every(r => selectedIds.includes(r.id))
  const toggleAll = () => setSelectedIds(allSelected ? [] : paged.map(r => r.id))
  const toggleOne = (id: string) =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleSave = (data: Omit<SubstituteRecord, "id">) => {
    if (editingRecord) {
      setRecords(prev => prev.map(r => r.id === editingRecord.id ? { id: r.id, ...data } : r))
    } else {
      setRecords(prev => [{ id: Date.now().toString(), ...data }, ...prev])
    }
    setFormOpen(false)
    setEditingRecord(null)
  }

  const handleStatusChange = (id: string, status: SubstituteStatus) => {
    setRecords(prev => prev.map(r => r.id === id ? { ...r, status } : r))
    if (editingRecord?.id === id) setEditingRecord(prev => prev ? { ...prev, status } : null)
  }

  const handleDelete = () => {
    setRecords(prev => prev.filter(r => !selectedIds.includes(r.id)))
    setSelectedIds([])
  }

  return (
    <div className="flex flex-col h-full bg-[#f5f5f5]">
      {/* 工具栏 */}
      <div className="px-4 py-2.5 bg-white border-b border-[#e8e8e8] flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="h-7 px-3 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white gap-1"
            onClick={() => { setEditingRecord(null); setFormOpen(true) }}
          >
            <Plus className="w-3.5 h-3.5" />新建
          </Button>
          <Button
            variant="outline" size="sm"
            className="h-7 px-3 text-xs gap-1 text-[#ff4d4f] border-[#ff4d4f] hover:bg-[#fff1f0]"
            disabled={selectedIds.length === 0}
            onClick={handleDelete}
          >
            <Trash2 className="w-3.5 h-3.5" />删除
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-3 text-xs gap-1">
            <Download className="w-3.5 h-3.5" />导出
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-3 text-xs gap-1">
            <FileText className="w-3.5 h-3.5" />导入
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-2 text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
          <div className="w-px h-4 bg-[#e8e8e8]" />
          <Button
            variant="outline" size="sm"
            className="h-7 px-3 text-xs gap-1 text-[#8c8c8c] hover:text-[#1677ff] hover:border-[#1677ff]"
            onClick={() => { setHistInitialMatnr(undefined); setHistDialogOpen(true) }}
          >
            <History className="w-3.5 h-3.5" />变更历史
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {/* 类型过滤 */}
          <select
            value={filterType}
            onChange={e => { setFilterType(e.target.value as SubType | "all"); setCurrentPage(1) }}
            className="h-7 px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] bg-white"
          >
            <option value="all">全部类型</option>
            <option value="1">全局替代</option>
            <option value="2">项目替代</option>
          </select>
          {/* 状态过滤 */}
          <select
            value={filterStatus}
            onChange={e => { setFilterStatus(e.target.value as SubstituteStatus | "all"); setCurrentPage(1) }}
            className="h-7 px-2 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] bg-white"
          >
            <option value="all">全部状态</option>
            <option value="草稿">草稿</option>
            <option value="审核中">审核中</option>
            <option value="已完成">已完成</option>
            <option value="已驳回">已驳回</option>
          </select>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-[#bfbfbf]" />
            <input
              value={searchText}
              onChange={e => { setSearchText(e.target.value); setCurrentPage(1) }}
              placeholder="搜索原料/替代料编码或名称"
              className="h-7 pl-7 pr-3 text-xs border border-[#d9d9d9] rounded outline-none focus:border-[#1677ff] w-56 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* 已选提示 */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-1.5 bg-[#e6f4ff] text-xs text-[#1677ff] border-b border-[#bae0ff] flex-shrink-0">
          已选择 {selectedIds.length} 条记录
        </div>
      )}

      {/* 表格 */}
      <div className="flex-1 overflow-auto">
        <table className="w-full text-xs border-collapse" style={{ minWidth: 1580 }}>
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#fafafa] border-b border-[#e8e8e8]">
              <th className="w-10 px-3 py-2 text-left border-r border-[#f0f0f0]">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} className="accent-[#1677ff]" />
              </th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-20">组织编码</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-16">工厂</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-32">主物料编码</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-36">主物料名称</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-32">规格型号</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap">替代料编码（多个）</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-24">替代类型</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-28">项目WBS</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-24">生效日期</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-24">失效日期</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-16">数据状态</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-20">版本号</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-20">创建人</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-24">创建日期</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-20">修改人</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] border-r border-[#f0f0f0] whitespace-nowrap w-24">修改日期</th>
              <th className="px-3 py-2 text-left font-medium text-[#595959] whitespace-nowrap w-20">流程状态</th>
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td colSpan={18} className="text-center py-16 text-[#bfbfbf]">暂无数据</td>
              </tr>
            ) : paged.map((row, idx) => (
              <tr
                key={row.id}
                className={`border-b border-[#f0f0f0] cursor-pointer transition-colors ${
                  selectedIds.includes(row.id) ? "bg-[#e6f4ff]" : idx % 2 === 1 ? "bg-[#fafafa]" : "bg-white"
                } hover:bg-[#f0f7ff]`}
                onClick={() => { setEditingRecord(row); setFormOpen(true) }}
              >
                <td className="px-3 py-2 border-r border-[#f0f0f0]" onClick={e => { e.stopPropagation(); toggleOne(row.id) }}>
                  <input type="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggleOne(row.id)} className="accent-[#1677ff]" />
                </td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959] font-mono">{row.orgId}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959] font-mono">{row.werks}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0]">
                  <span className="text-[#1677ff] font-mono">{row.matnrOri}</span>
                </td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#262626]">{row.oriName}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959]">{row.oriSpec || "-"}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0]">
                  <div className="flex flex-wrap gap-1">
                    {row.subItems.map(s => (
                      <span key={s.id} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-[#f0f7ff] text-[#1677ff] border border-[#bae0ff] font-mono whitespace-nowrap">
                        {s.matnrSub}
                      </span>
                    ))}
                    {row.subItems.length === 0 && <span className="text-[#bfbfbf]">-</span>}
                  </div>
                </td>
                <td className="px-3 py-2 border-r border-[#f0f0f0]">
                  <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${row.subType === "1" ? "bg-[#f0f7ff] text-[#1677ff]" : "bg-[#fff7e6] text-[#fa8c16]"}`}>
                    {SUB_TYPE_LABEL[row.subType]}
                  </span>
                </td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959] font-mono">{row.pspid || "-"}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959]">{row.vdatu}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959]">{row.bdatu === "9999-12-31" ? "长期有效" : row.bdatu}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0]">
                  <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${DATA_STATUS_COLOR[row.dataStatus]}`}>
                    {DATA_STATUS_LABEL[row.dataStatus]}
                  </span>
                </td>
                <td className="px-3 py-2 border-r border-[#f0f0f0]" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => { setHistInitialMatnr(row.matnrOri); setHistDialogOpen(true) }}
                    className="flex items-center gap-1 text-[#8c8c8c] hover:text-[#1677ff] transition-colors group"
                    title="查看变更历史"
                  >
                    <History className="w-3 h-3 group-hover:text-[#1677ff]" />
                    <span className="group-hover:underline">{row.subVer}</span>
                  </button>
                </td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959]">{row.creator || "-"}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959]">{row.createDate || "-"}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959]">{row.modifier || "-"}</td>
                <td className="px-3 py-2 border-r border-[#f0f0f0] text-[#595959]">{row.modifyDate || "-"}</td>
                <td className="px-3 py-2">
                  <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${STATUS_COLOR[row.status]}`}>
                    {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      <div className="px-4 py-2 bg-white border-t border-[#e8e8e8] flex items-center justify-between flex-shrink-0">
        <span className="text-xs text-[#8c8c8c]">共 {filtered.length} 条</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] disabled:opacity-40 hover:border-[#1677ff] hover:text-[#1677ff] transition-colors"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <span className="text-xs px-2 text-[#595959]">{currentPage} / {totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="h-6 w-6 flex items-center justify-center rounded border border-[#d9d9d9] disabled:opacity-40 hover:border-[#1677ff] hover:text-[#1677ff] transition-colors"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <SubstituteMaterialFormDialog
        open={formOpen}
        onOpenChange={open => { setFormOpen(open); if (!open) setEditingRecord(null) }}
        initialData={editingRecord}
        histRecords={MOCK_HIST}
        onSave={handleSave}
        onStatusChange={handleStatusChange}
      />

      <SubstituteHistoryDialog
        open={histDialogOpen}
        onOpenChange={setHistDialogOpen}
        records={histRecords}
        initialMatnrOri={histInitialMatnr}
      />
    </div>
  )
}
