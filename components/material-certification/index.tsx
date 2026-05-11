"use client"

import { useState, useMemo } from "react"
import { Search, Plus, Trash2, RefreshCw, Download, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { CertFormDialog } from "./cert-form-dialog"

// ——— 类型定义 ———
export interface CertificationRecord {
  id: string
  serialNo: string          // 流水号
  title: string             // 标题
  applicant: string         // 申请人
  applyDate: string         // 申请日期
  company: string           // 所属公司
  purchaseReason: string    // 采购原因
  deliveryAddress: string   // 交货地址
  contactPerson: string     // 收货联系人
  rdEngineer: string        // 对接的研发工程师
  purchaseEngineer: string  // 对接采购工程师
  mcEngineer: string        // 对接MC工程师
  status: '草稿' | '审核中' | '已完成' | '已驳回'
}

// ——— Mock 数据 ———
const MOCK_DATA: CertificationRecord[] = [
  {
    id: "1",
    serialNo: "TEST-20260408-0018",
    title: "02_新物料导入样品测试申请单-王星星-2026-04-08",
    applicant: "王星星",
    applyDate: "2026-04-08",
    company: "拉普拉斯集团",
    purchaseReason: "测试",
    deliveryAddress: "测试公司001",
    contactPerson: "张三",
    rdEngineer: "李四",
    purchaseEngineer: "王五",
    mcEngineer: "赵六",
    status: "审核中",
  },
  {
    id: "2",
    serialNo: "TEST-20260320-0012",
    title: "05_碳化硅模块认证申请单-陈明-2026-03-20",
    applicant: "陈明",
    applyDate: "2026-03-20",
    company: "拉普拉斯集团",
    purchaseReason: "新供应商引入",
    deliveryAddress: "深圳工厂A栋",
    contactPerson: "李丽",
    rdEngineer: "张工",
    purchaseEngineer: "刘采购",
    mcEngineer: "吴MC",
    status: "已完成",
  },
  {
    id: "3",
    serialNo: "TEST-20260215-0005",
    title: "03_IGBT模块替代认证申请单-赵凯-2026-02-15",
    applicant: "赵凯",
    applyDate: "2026-02-15",
    company: "拉普拉斯集团",
    purchaseReason: "替代认证",
    deliveryAddress: "上海研发中心",
    contactPerson: "王秘书",
    rdEngineer: "孙研发",
    purchaseEngineer: "周采购",
    mcEngineer: "钱MC",
    status: "草稿",
  },
  {
    id: "4",
    serialNo: "TEST-20260110-0003",
    title: "01_电容器来料认证申请单-黄鑫-2026-01-10",
    applicant: "黄鑫",
    applyDate: "2026-01-10",
    company: "拉普拉斯集团",
    purchaseReason: "来料认证",
    deliveryAddress: "广州基地二期",
    contactPerson: "刘联系",
    rdEngineer: "冯研发",
    purchaseEngineer: "陈采购",
    mcEngineer: "郑MC",
    status: "已驳回",
  },
  {
    id: "5",
    serialNo: "TEST-20251228-0009",
    title: "04_磁性元件批次认证申请单-林伟-2025-12-28",
    applicant: "林伟",
    applyDate: "2025-12-28",
    company: "拉普拉斯集团",
    purchaseReason: "批次认证",
    deliveryAddress: "成都工厂",
    contactPerson: "赵联系",
    rdEngineer: "许研发",
    purchaseEngineer: "杨采购",
    mcEngineer: "朱MC",
    status: "审核中",
  },
]

const STATUS_CONFIG: Record<CertificationRecord['status'], { bg: string; text: string }> = {
  '草稿':  { bg: 'bg-[#f5f5f5]',  text: 'text-[#8c8c8c]' },
  '审核中': { bg: 'bg-[#e6f4ff]',  text: 'text-[#1677ff]' },
  '已完成': { bg: 'bg-[#f6ffed]',  text: 'text-[#389e0d]' },
  '已驳回': { bg: 'bg-[#fff1f0]',  text: 'text-[#cf1322]' },
}

// ——— 搜索栏 ———
interface SearchBarProps {
  onSearch: (v: { serialNo: string; applicant: string; status: string }) => void
}
function CertSearchBar({ onSearch }: SearchBarProps) {
  const [serialNo, setSerialNo] = useState("")
  const [applicant, setApplicant] = useState("")
  const [status, setStatus] = useState("")

  const handleSearch = () => onSearch({ serialNo, applicant, status })
  const handleReset = () => {
    setSerialNo(""); setApplicant(""); setStatus("")
    onSearch({ serialNo: "", applicant: "", status: "" })
  }

  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-white border-b border-[#e8e8e8] flex-wrap">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-[#595959] whitespace-nowrap">流水号：</span>
        <Input
          className="h-7 text-xs w-36"
          placeholder="请输入流水号"
          value={serialNo}
          onChange={e => setSerialNo(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-[#595959] whitespace-nowrap">申请人：</span>
        <Input
          className="h-7 text-xs w-28"
          placeholder="请输入申请人"
          value={applicant}
          onChange={e => setApplicant(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-[#595959] whitespace-nowrap">状态：</span>
        <select
          className="h-7 text-xs border border-[#d9d9d9] rounded px-2 bg-white text-[#262626] focus:outline-none focus:border-[#1677ff]"
          value={status}
          onChange={e => setStatus(e.target.value)}
        >
          <option value="">全部</option>
          <option value="草稿">草稿</option>
          <option value="审核中">审核中</option>
          <option value="已完成">已完成</option>
          <option value="已驳回">已驳回</option>
        </select>
      </div>
      <Button size="sm" className="h-7 px-3 bg-[#1677ff] hover:bg-[#0958d9] text-white text-xs" onClick={handleSearch}>
        <Search className="w-3.5 h-3.5 mr-1" />搜索
      </Button>
      <Button size="sm" variant="outline" className="h-7 px-3 text-xs" onClick={handleReset}>
        <RefreshCw className="w-3.5 h-3.5 mr-1" />重置
      </Button>
    </div>
  )
}

// ——— 工具栏 ———
interface ToolbarProps {
  selectedCount: number
  onNew: () => void
  onDelete: () => void
}
function CertToolbar({ selectedCount, onNew, onDelete }: ToolbarProps) {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-white border-b border-[#e8e8e8]">
      <Button size="sm" className="h-7 px-3 bg-[#1677ff] hover:bg-[#0958d9] text-white text-xs" onClick={onNew}>
        <Plus className="w-3.5 h-3.5 mr-1" />新建
      </Button>
      <Button
        size="sm" variant="outline"
        className="h-7 px-3 text-xs text-[#cf1322] border-[#ffa39e] hover:bg-[#fff1f0] disabled:opacity-40"
        disabled={selectedCount === 0}
        onClick={onDelete}
      >
        <Trash2 className="w-3.5 h-3.5 mr-1" />删除
      </Button>
      <Button size="sm" variant="outline" className="h-7 px-3 text-xs">
        <Download className="w-3.5 h-3.5 mr-1" />导出
      </Button>
      <Button size="sm" variant="outline" className="h-7 px-3 text-xs">
        <Upload className="w-3.5 h-3.5 mr-1" />导入
      </Button>
      {selectedCount > 0 && (
        <span className="ml-2 text-xs text-[#1677ff]">已选择 {selectedCount} 项</span>
      )}
    </div>
  )
}

// ——— 表格列定义 ———
const COLUMNS = [
  { key: 'serialNo',         label: '流水号',           width: 'w-40' },
  { key: 'title',            label: '标题',             width: 'w-72' },
  { key: 'applicant',        label: '申请人',           width: 'w-20' },
  { key: 'applyDate',        label: '申请日期',         width: 'w-24' },
  { key: 'company',          label: '所属公司',         width: 'w-28' },
  { key: 'purchaseReason',   label: '采购原因',         width: 'w-24' },
  { key: 'deliveryAddress',  label: '交货地址',         width: 'w-28' },
  { key: 'contactPerson',    label: '收货联系人',       width: 'w-20' },
  { key: 'rdEngineer',       label: '对接的研发工程师', width: 'w-28' },
  { key: 'purchaseEngineer', label: '对接采购工程师',   width: 'w-24' },
  { key: 'mcEngineer',       label: '对接MC工程师',     width: 'w-24' },
  { key: 'status',           label: '状态',             width: 'w-20' },
]

// ——— 主页面 ———
export function MaterialCertificationPage() {
  const [records, setRecords] = useState<CertificationRecord[]>(MOCK_DATA)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [filters, setFilters] = useState({ serialNo: '', applicant: '', status: '' })
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit' | 'view'>('create')
  const [activeRecord, setActiveRecord] = useState<CertificationRecord | undefined>(undefined)

  const filtered = useMemo(() => {
    return records.filter(r => {
      if (filters.serialNo && !r.serialNo.toLowerCase().includes(filters.serialNo.toLowerCase())) return false
      if (filters.applicant && !r.applicant.includes(filters.applicant)) return false
      if (filters.status && r.status !== filters.status) return false
      return true
    })
  }, [records, filters])

  const allSelected = filtered.length > 0 && filtered.every(r => selectedIds.includes(r.id))

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !filtered.map(r => r.id).includes(id)))
    } else {
      setSelectedIds(prev => [...new Set([...prev, ...filtered.map(r => r.id)])])
    }
  }

  const toggleOne = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const handleDelete = () => {
    setRecords(prev => prev.filter(r => !selectedIds.includes(r.id)))
    setSelectedIds([])
  }

  const handleNew = () => {
    setActiveRecord(undefined)
    setDialogMode('create')
    setDialogOpen(true)
  }

  const handleEdit = (record: CertificationRecord) => {
    setActiveRecord(record)
    setDialogMode('edit')
    setDialogOpen(true)
  }

  const handleView = (record: CertificationRecord) => {
    setActiveRecord(record)
    setDialogMode('view')
    setDialogOpen(true)
  }

  const handleSave = (data: Partial<CertificationRecord>) => {
    if (dialogMode === 'create') {
      const newRecord: CertificationRecord = {
        id: Date.now().toString(),
        serialNo: `TEST-${new Date().toISOString().slice(0,10).replace(/-/g,'')}-${String(records.length + 1).padStart(4,'0')}`,
        title: data.title || '',
        applicant: data.applicant || '王星星',
        applyDate: data.applyDate || new Date().toISOString().slice(0,10),
        company: data.company || '拉普拉斯集团',
        purchaseReason: data.purchaseReason || '',
        deliveryAddress: data.deliveryAddress || '',
        contactPerson: data.contactPerson || '',
        rdEngineer: data.rdEngineer || '',
        purchaseEngineer: data.purchaseEngineer || '',
        mcEngineer: data.mcEngineer || '',
        status: data.status || '草稿',
      }
      setRecords(prev => [newRecord, ...prev])
    } else if (dialogMode === 'edit' && activeRecord) {
      setRecords(prev => prev.map(r => r.id === activeRecord.id ? { ...r, ...data } : r))
    }
    setDialogOpen(false)
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-[#f5f7fa]">
      <CertSearchBar onSearch={setFilters} />
      <CertToolbar
        selectedCount={selectedIds.length}
        onNew={handleNew}
        onDelete={handleDelete}
      />

      {/* 表格 */}
      <div className="flex-1 overflow-auto px-4 py-3">
        <div className="bg-white rounded border border-[#e8e8e8] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-max">
              <thead className="bg-[#f5f7fa] sticky top-0 z-10">
                <tr className="border-b border-[#e8e8e8]">
                  <th className="px-3 py-2.5 w-10 text-center">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={toggleAll}
                      className="h-4 w-4"
                    />
                  </th>
                  {COLUMNS.map(col => (
                    <th
                      key={col.key}
                      className={`px-3 py-2.5 text-left font-medium text-[#595959] whitespace-nowrap ${col.width}`}
                    >
                      {col.label}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-center font-medium text-[#595959] whitespace-nowrap w-20">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={COLUMNS.length + 2} className="px-3 py-16 text-center text-[#bfbfbf]">
                      暂无数据
                    </td>
                  </tr>
                ) : (
                  filtered.map((row, idx) => {
                    const isSelected = selectedIds.includes(row.id)
                    const statusCfg = STATUS_CONFIG[row.status]
                    return (
                      <tr
                        key={row.id}
                        className={`border-b border-[#f0f0f0] transition-colors ${
                          isSelected ? 'bg-[#e6f4ff]' : idx % 2 === 0 ? 'bg-white hover:bg-[#f5f9ff]' : 'bg-[#fafbfc] hover:bg-[#f5f9ff]'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleOne(row.id)}
                            className="h-4 w-4"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-[#1677ff] font-medium whitespace-nowrap">{row.serialNo}</td>
                        <td className="px-3 py-2.5 text-[#262626] max-w-[18rem] truncate" title={row.title}>{row.title || '-'}</td>
                        <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{row.applicant || '-'}</td>
                        <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{row.applyDate || '-'}</td>
                        <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{row.company || '-'}</td>
                        <td className="px-3 py-2.5 text-[#595959]">{row.purchaseReason || '-'}</td>
                        <td className="px-3 py-2.5 text-[#595959] whitespace-nowrap">{row.deliveryAddress || '-'}</td>
                        <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{row.contactPerson || '-'}</td>
                        <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{row.rdEngineer || '-'}</td>
                        <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{row.purchaseEngineer || '-'}</td>
                        <td className="px-3 py-2.5 text-[#262626] whitespace-nowrap">{row.mcEngineer || '-'}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-medium ${statusCfg.bg} ${statusCfg.text}`}>
                            {row.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            className="text-[#1677ff] hover:text-[#0958d9] text-xs mr-2"
                            onClick={() => handleView(row)}
                          >
                            查看
                          </button>
                          <button
                            className="text-[#595959] hover:text-[#262626] text-xs"
                            onClick={() => handleEdit(row)}
                          >
                            编辑
                          </button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <CertFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={dialogMode}
        record={activeRecord}
        onSave={handleSave}
      />
    </div>
  )
}
