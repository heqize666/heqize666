"use client"

import { useState, useMemo, useRef } from "react"
import {
  Plus, Trash2, Save, Upload, Download, Search, RotateCcw, Pencil, X, Check, ChevronUp, ChevronDown
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  useStandardHoursStore,
  approvalStatusMap,
  type StandardHoursRecord,
  type ApprovalStatus,
} from "@/lib/standard-hours-store"

// ─── 搜索栏 ───────────────────────────────────────────────────────────────────
function SearchBar({
  onSearch,
  onReset,
}: {
  onSearch: (v: { machineType: string; process: string; generation: string }) => void
  onReset: () => void
}) {
  const [machineType, setMachineType] = useState("")
  const [process, setProcess] = useState("")
  const [generation, setGeneration] = useState("")

  const handleSearch = () => onSearch({ machineType, process, generation })
  const handleReset = () => {
    setMachineType("")
    setProcess("")
    setGeneration("")
    onReset()
  }

  return (
    <div className="flex items-center gap-4 px-4 py-2.5 bg-white border-b border-[#e8e8e8]">
      <div className="flex items-center gap-2">
        <Label className="text-xs text-[#333] whitespace-nowrap">机型:</Label>
        <Input
          value={machineType}
          onChange={e => setMachineType(e.target.value)}
          className="h-7 text-xs w-44 border-[#d9d9d9]"
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
      </div>
      <div className="flex items-center gap-2">
        <Label className="text-xs text-[#333] whitespace-nowrap">工艺:</Label>
        <Input
          value={process}
          onChange={e => setProcess(e.target.value)}
          className="h-7 text-xs w-44 border-[#d9d9d9]"
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
      </div>
      <div className="flex items-center gap-2">
        <Label className="text-xs text-[#333] whitespace-nowrap">代次:</Label>
        <Input
          value={generation}
          onChange={e => setGeneration(e.target.value)}
          className="h-7 text-xs w-44 border-[#d9d9d9]"
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
        />
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Button size="sm" className="h-7 text-xs bg-[#4a90d9] hover:bg-[#357abd] gap-1.5" onClick={handleSearch}>
          <Search className="w-3.5 h-3.5" />查询
        </Button>
        <Button size="sm" variant="outline" className="h-7 text-xs border-[#d9d9d9] gap-1.5" onClick={handleReset}>
          <RotateCcw className="w-3.5 h-3.5" />重置
        </Button>
      </div>
    </div>
  )
}

// ─── 工具栏 ───────────────────────────────────────────────────────────────────
function Toolbar({
  selectedCount,
  onAdd,
  onDelete,
  onExport,
  onImport,
  onSave,
  pendingSave,
}: {
  selectedCount: number
  onAdd: () => void
  onDelete: () => void
  onExport: () => void
  onImport: () => void
  onSave: () => void
  pendingSave: boolean
}) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-[#e8e8e8]">
      <Button
        size="sm"
        className="h-7 text-xs gap-1.5 bg-[#52c41a] hover:bg-[#389e0d]"
        onClick={onSave}
        disabled={!pendingSave}
      >
        <Save className="w-3.5 h-3.5" />保存
      </Button>
      <Button size="sm" className="h-7 text-xs gap-1.5 bg-[#4a90d9] hover:bg-[#357abd]" onClick={onAdd}>
        <Plus className="w-3.5 h-3.5" />新增
      </Button>
      <Button
        size="sm"
        className="h-7 text-xs gap-1.5 bg-[#ff4d4f] hover:bg-[#cf1322]"
        onClick={onDelete}
        disabled={selectedCount === 0}
      >
        <Trash2 className="w-3.5 h-3.5" />删除
      </Button>
      <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5 border-[#4a90d9] text-[#4a90d9]" onClick={onExport}>
        <Download className="w-3.5 h-3.5" />导出
      </Button>
      <Button size="sm" variant="outline" className="h-7 text-xs gap-1.5 border-[#4a90d9] text-[#4a90d9]" onClick={onImport}>
        <Upload className="w-3.5 h-3.5" />导入
      </Button>
    </div>
  )
}

// ─── 新增/编辑弹窗 ────────────────────────────────────────────────────────────
const EMPTY_FORM = {
  machineType: '',
  generation: '',
  pipeDiameter: '',
  cabinetCount: 0,
  pipeCount: 0,
  process: '',
  standardHours: 0,
  approvalStatus: 'pending' as ApprovalStatus,
  remark: '',
}

function EditDialog({
  open,
  record,
  onClose,
  onSave,
}: {
  open: boolean
  record: StandardHoursRecord | null
  onClose: () => void
  onSave: (data: Omit<StandardHoursRecord, 'id' | 'createdAt' | 'updatedAt'>) => void
}) {
  const [form, setForm] = useState({ ...EMPTY_FORM })

  if (!open) return null

  // 每次打开时初始化
  const init = record ? {
    machineType: record.machineType,
    generation: record.generation,
    pipeDiameter: record.pipeDiameter,
    cabinetCount: record.cabinetCount,
    pipeCount: record.pipeCount,
    process: record.process,
    standardHours: record.standardHours,
    approvalStatus: record.approvalStatus,
    remark: record.remark || '',
  } : { ...EMPTY_FORM }

  const Field = ({
    label, field, type = 'text', required,
  }: {
    label: string
    field: keyof typeof EMPTY_FORM
    type?: string
    required?: boolean
  }) => (
    <div className="space-y-1">
      <Label className="text-xs text-[#333]">
        {required && <span className="text-red-500 mr-0.5">*</span>}{label}
      </Label>
      <Input
        type={type}
        defaultValue={String(init[field] ?? '')}
        onChange={e => {
          const val = type === 'number' ? Number(e.target.value) : e.target.value
          setForm(prev => ({ ...prev, [field]: val }))
        }}
        className="h-8 text-sm border-[#d9d9d9]"
      />
    </div>
  )

  const handleSave = () => {
    const merged = { ...init, ...form }
    if (!merged.machineType || !merged.process) return
    onSave(merged as Omit<StandardHoursRecord, 'id' | 'createdAt' | 'updatedAt'>)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-[560px] flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e8e8e8]">
          <h3 className="text-sm font-semibold text-[#262626]">
            {record ? '编辑标准工时' : '新增标准工时'}
          </h3>
          <button onClick={onClose} className="text-[#8c8c8c] hover:text-[#595959]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <Field label="机型" field="machineType" required />
          <Field label="代次" field="generation" required />
          <Field label="管径" field="pipeDiameter" />
          <Field label="柜体数" field="cabinetCount" type="number" />
          <Field label="管数" field="pipeCount" type="number" />
          <Field label="工艺" field="process" required />
          <Field label="标准工时（分钟）" field="standardHours" type="number" required />
          <div className="space-y-1">
            <Label className="text-xs text-[#333]">审批状态</Label>
            <select
              defaultValue={init.approvalStatus}
              onChange={e => setForm(prev => ({ ...prev, approvalStatus: e.target.value as ApprovalStatus }))}
              className="w-full h-8 text-sm border border-[#d9d9d9] rounded-md px-2.5 bg-white text-[#333] outline-none focus:border-[#4a90d9]"
            >
              <option value="pending">未审批</option>
              <option value="approved">已审批</option>
              <option value="rejected">已驳回</option>
            </select>
          </div>
          <div className="col-span-2 space-y-1">
            <Label className="text-xs text-[#333]">备注</Label>
            <Input
              defaultValue={init.remark}
              onChange={e => setForm(prev => ({ ...prev, remark: e.target.value }))}
              className="h-8 text-sm border-[#d9d9d9]"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 px-5 py-3 border-t border-[#e8e8e8] bg-[#fafafa] rounded-b-lg">
          <Button size="sm" variant="outline" className="text-xs h-7 border-[#d9d9d9]" onClick={onClose}>取消</Button>
          <Button size="sm" className="text-xs h-7 bg-[#4a90d9] hover:bg-[#357abd]" onClick={handleSave}>
            <Check className="w-3.5 h-3.5 mr-1" />保存
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── 表格 ─────────────────────────────────────────────────────────────────────
type SortKey = keyof Pick<StandardHoursRecord, 'machineType' | 'generation' | 'standardHours' | 'createdAt' | 'approvalStatus'>

function DataTable({
  data,
  selectedIds,
  onSelectChange,
  onEdit,
}: {
  data: StandardHoursRecord[]
  selectedIds: Set<string>
  onSelectChange: (ids: Set<string>) => void
  onEdit: (record: StandardHoursRecord) => void
}) {
  const [sortKey, setSortKey] = useState<SortKey | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const allChecked = data.length > 0 && data.every(r => selectedIds.has(r.id))
  const indeterminate = !allChecked && data.some(r => selectedIds.has(r.id))

  const toggleAll = () => {
    if (allChecked) {
      onSelectChange(new Set())
    } else {
      onSelectChange(new Set(data.map(r => r.id)))
    }
  }

  const toggleRow = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onSelectChange(next)
  }

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const sorted = useMemo(() => {
    if (!sortKey) return data
    return [...data].sort((a, b) => {
      const va = a[sortKey]
      const vb = b[sortKey]
      const cmp = String(va).localeCompare(String(vb), 'zh-CN', { numeric: true })
      return sortDir === 'asc' ? cmp : -cmp
    })
  }, [data, sortKey, sortDir])

  const SortBtn = ({ col }: { col: SortKey }) => (
    <button className="ml-1 inline-flex flex-col opacity-50 hover:opacity-100" onClick={() => handleSort(col)}>
      <ChevronUp className={`w-2.5 h-2.5 -mb-0.5 ${sortKey === col && sortDir === 'asc' ? 'opacity-100 text-[#4a90d9]' : ''}`} />
      <ChevronDown className={`w-2.5 h-2.5 ${sortKey === col && sortDir === 'desc' ? 'opacity-100 text-[#4a90d9]' : ''}`} />
    </button>
  )

  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full border-collapse text-xs">
        <thead className="sticky top-0 z-10 bg-[#e8f0f8] border-b border-[#c8d8ea]">
          <tr>
            <th className="w-8 px-3 py-2.5 text-center border-r border-[#c8d8ea]">
              <input
                type="checkbox"
                checked={allChecked}
                ref={el => { if (el) el.indeterminate = indeterminate }}
                onChange={toggleAll}
                className="w-3.5 h-3.5 cursor-pointer accent-[#4a90d9]"
              />
            </th>
            <th className="w-12 px-3 py-2.5 text-center font-medium text-[#333] border-r border-[#c8d8ea]">序号</th>
            <th className="px-3 py-2.5 text-left font-medium text-[#333] border-r border-[#c8d8ea] min-w-[120px]">
              机型<SortBtn col="machineType" />
            </th>
            <th className="px-3 py-2.5 text-left font-medium text-[#333] border-r border-[#c8d8ea] min-w-[100px]">
              代次<SortBtn col="generation" />
            </th>
            <th className="px-3 py-2.5 text-center font-medium text-[#333] border-r border-[#c8d8ea] w-20">管径</th>
            <th className="px-3 py-2.5 text-center font-medium text-[#333] border-r border-[#c8d8ea] w-20">柜体数</th>
            <th className="px-3 py-2.5 text-center font-medium text-[#333] border-r border-[#c8d8ea] w-20">管数</th>
            <th className="px-3 py-2.5 text-left font-medium text-[#333] border-r border-[#c8d8ea] min-w-[80px]">工艺</th>
            <th className="px-3 py-2.5 text-center font-medium text-[#333] border-r border-[#c8d8ea] min-w-[100px]">
              <span className="inline-flex items-center gap-1">
                <Pencil className="w-3 h-3 text-[#4a90d9]" />标准工时
              </span>
              <SortBtn col="standardHours" />
            </th>
            <th className="px-3 py-2.5 text-center font-medium text-[#333] border-r border-[#c8d8ea] w-20">
              审批状态<SortBtn col="approvalStatus" />
            </th>
            <th className="px-3 py-2.5 text-left font-medium text-[#333] border-r border-[#c8d8ea] min-w-[180px]">
              创建时间<SortBtn col="createdAt" />
            </th>
            <th className="px-3 py-2.5 text-center font-medium text-[#333] w-16">操作</th>
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={12} className="py-16 text-center text-[#8c8c8c]">暂无数据</td>
            </tr>
          ) : (
            sorted.map((record, index) => {
              const statusInfo = approvalStatusMap[record.approvalStatus]
              const isSelected = selectedIds.has(record.id)
              return (
                <tr
                  key={record.id}
                  className={`border-b border-[#f0f0f0] transition-colors ${isSelected ? 'bg-[#e8f1fb]' : index % 2 === 0 ? 'bg-white' : 'bg-[#fafcff]'} hover:bg-[#f0f7ff]`}
                >
                  <td className="px-3 py-2 text-center border-r border-[#f0f0f0]">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleRow(record.id)}
                      className="w-3.5 h-3.5 cursor-pointer accent-[#4a90d9]"
                    />
                  </td>
                  <td className="px-3 py-2 text-center text-[#8c8c8c] border-r border-[#f0f0f0]">{index + 1}</td>
                  <td className="px-3 py-2 font-medium text-[#262626] border-r border-[#f0f0f0]">{record.machineType}</td>
                  <td className="px-3 py-2 text-[#595959] border-r border-[#f0f0f0]">{record.generation}</td>
                  <td className="px-3 py-2 text-center text-[#595959] border-r border-[#f0f0f0]">{record.pipeDiameter || '-'}</td>
                  <td className="px-3 py-2 text-center text-[#595959] border-r border-[#f0f0f0]">{record.cabinetCount}</td>
                  <td className="px-3 py-2 text-center text-[#595959] border-r border-[#f0f0f0]">{record.pipeCount}</td>
                  <td className="px-3 py-2 text-[#595959] border-r border-[#f0f0f0]">{record.process}</td>
                  <td className="px-3 py-2 text-center font-semibold text-[#262626] border-r border-[#f0f0f0]">
                    <span className="inline-flex items-center gap-1">
                      {record.standardHours}
                      <span className="text-[10px] font-normal text-[#8c8c8c]">min</span>
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center border-r border-[#f0f0f0]">
                    <span
                      className="inline-block px-2 py-0.5 rounded text-[10px] font-medium"
                      style={{ color: statusInfo.color, backgroundColor: statusInfo.bgColor }}
                    >
                      {statusInfo.label}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-[#8c8c8c] whitespace-nowrap border-r border-[#f0f0f0]">{record.createdAt}</td>
                  <td className="px-3 py-2 text-center">
                    <button
                      className="text-[#4a90d9] hover:text-[#357abd] hover:underline text-xs font-medium"
                      onClick={() => onEdit(record)}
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
  )
}

// ─── 主模块 ───────────────────────────────────────────────────────────────────
export function StandardHoursPage() {
  const { records, addRecord, updateRecord, deleteRecords } = useStandardHoursStore()

  const [filters, setFilters] = useState({ machineType: '', process: '', generation: '' })
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [editRecord, setEditRecord] = useState<StandardHoursRecord | null>(null)
  const [showDialog, setShowDialog] = useState(false)
  const [pendingSave, setPendingSave] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    return records.filter(r => {
      if (filters.machineType && !r.machineType.toLowerCase().includes(filters.machineType.toLowerCase())) return false
      if (filters.process && !r.process.toLowerCase().includes(filters.process.toLowerCase())) return false
      if (filters.generation && !r.generation.toLowerCase().includes(filters.generation.toLowerCase())) return false
      return true
    })
  }, [records, filters])

  const handleAdd = () => {
    setEditRecord(null)
    setShowDialog(true)
  }

  const handleEdit = (record: StandardHoursRecord) => {
    setEditRecord(record)
    setShowDialog(true)
  }

  const handleSaveDialog = (data: Omit<StandardHoursRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (editRecord) {
      updateRecord(editRecord.id, data)
    } else {
      addRecord(data)
    }
    setShowDialog(false)
    setPendingSave(true)
  }

  const handleDelete = () => {
    if (selectedIds.size === 0) return
    if (!window.confirm(`确定删除选中的 ${selectedIds.size} 条记录？`)) return
    deleteRecords(Array.from(selectedIds))
    setSelectedIds(new Set())
    setPendingSave(true)
  }

  const handleSave = () => {
    // 数据已实时持久化到 store，此处模拟"提交保存"操作
    setPendingSave(false)
  }

  const handleExport = () => {
    const target = filtered.length > 0 ? filtered : records
    const header = ['序号', '机型', '代次', '管径', '柜体数', '管数', '工艺', '标准工时(min)', '审批状态', '创建时间']
    const rows = target.map((r, i) => [
      i + 1, r.machineType, r.generation, r.pipeDiameter,
      r.cabinetCount, r.pipeCount, r.process, r.standardHours,
      approvalStatusMap[r.approvalStatus].label, r.createdAt,
    ])
    const csv = [header, ...rows].map(row => row.join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `标准工时_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      const lines = text.split('\n').slice(1) // 跳过 header
      lines.forEach(line => {
        const cols = line.split(',')
        if (cols.length < 8) return
        addRecord({
          machineType: cols[1]?.trim() || '',
          generation: cols[2]?.trim() || '',
          pipeDiameter: cols[3]?.trim() || '',
          cabinetCount: Number(cols[4]) || 0,
          pipeCount: Number(cols[5]) || 0,
          process: cols[6]?.trim() || '',
          standardHours: Number(cols[7]) || 0,
          approvalStatus: 'pending',
        })
      })
      setPendingSave(true)
    }
    reader.readAsText(file, 'utf-8')
    e.target.value = ''
  }

  return (
    <div className="flex flex-col h-full bg-[#f0f2f5]">
      {/* 页面标题 */}
      <div className="px-4 py-3 bg-white border-b border-[#e8e8e8] flex items-center justify-between">
        <h1 className="text-base font-semibold text-[#262626]">标准工时管理</h1>
        <span className="text-xs text-[#8c8c8c]">共 {filtered.length} 条记录</span>
      </div>

      {/* 搜索栏 */}
      <SearchBar
        onSearch={v => setFilters(v)}
        onReset={() => setFilters({ machineType: '', process: '', generation: '' })}
      />

      {/* 工具栏 */}
      <Toolbar
        selectedCount={selectedIds.size}
        onAdd={handleAdd}
        onDelete={handleDelete}
        onExport={handleExport}
        onImport={handleImport}
        onSave={handleSave}
        pendingSave={pendingSave}
      />

      {/* 表格区 */}
      <div className="flex-1 overflow-hidden m-3 bg-white rounded-lg border border-[#e8e8e8] shadow-sm flex flex-col">
        <DataTable
          data={filtered}
          selectedIds={selectedIds}
          onSelectChange={setSelectedIds}
          onEdit={handleEdit}
        />
      </div>

      {/* 新增/编辑弹窗 */}
      <EditDialog
        open={showDialog}
        record={editRecord}
        onClose={() => setShowDialog(false)}
        onSave={handleSaveDialog}
      />

      {/* 导入文件选择器 */}
      <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
    </div>
  )
}
