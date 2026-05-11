"use client"

import { useState, useMemo } from "react"
import { Search, X, Plus, Trash2, ChevronRight } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { mockEBOMRecords, mockBOMItems, mockProjects, type EBOMRecord, type BOMItem, type ProjectInfo, bomStatusMap } from "@/lib/ebom-types"

// ── 长交期物料行 ──────────────────────────────────────────────
interface LongLeadItem {
  id: string
  materialCode: string
  materialName: string
  unitQty: number
  totalQty: number
  unit: string
  specModel: string
  sourceBOM: string   // 来源BOM物料编码
}

// ── 工具：将 BOMItem[] 构建为 id->children 的树 ──────────────
function buildTree(items: BOMItem[], rootParentId: string): BOMItem[] {
  const map = new Map<string, BOMItem[]>()
  for (const item of items) {
    if (!map.has(item.parentId)) map.set(item.parentId, [])
    map.get(item.parentId)!.push(item)
  }
  return map.get(rootParentId) ?? []
}

function collectAllIds(items: BOMItem[], childMap: Map<string, BOMItem[]>): string[] {
  const result: string[] = []
  const visit = (list: BOMItem[]) => {
    for (const item of list) {
      result.push(item.id)
      const children = childMap.get(item.id)
      if (children?.length) visit(children)
    }
  }
  visit(items)
  return result
}

// ── 树行渲染（递归） ──────────────────────────────────────────
function BOMTreeRows({
  items,
  childMap,
  depth,
  expanded,
  onToggle,
  checked,
  onCheck,
}: {
  items: BOMItem[]
  childMap: Map<string, BOMItem[]>
  depth: number
  expanded: Set<string>
  onToggle: (id: string) => void
  checked: Set<string>
  onCheck: (id: string) => void
}) {
  return (
    <>
      {items.map(item => {
        const children = childMap.get(item.id) ?? []
        const hasChildren = children.length > 0
        const isExpanded = expanded.has(item.id)
        return (
          <>
            <tr
              key={item.id}
              className={cn(
                "border-b border-[#f0f0f0] hover:bg-[#f5f9ff] transition-colors",
                checked.has(item.id) && "bg-[#e6f4ff]"
              )}
            >
              {/* 复选框 */}
              <td className="px-3 py-1.5 text-center w-9">
                <input
                  type="checkbox"
                  checked={checked.has(item.id)}
                  onChange={() => onCheck(item.id)}
                  className="accent-[#4a90d9] cursor-pointer"
                />
              </td>
              {/* 展开 + 物料编码 */}
              <td className="px-2 py-1.5">
                <div className="flex items-center" style={{ paddingLeft: depth * 16 }}>
                  {hasChildren ? (
                    <button
                      onClick={() => onToggle(item.id)}
                      className="mr-1 text-[#999] hover:text-[#4a90d9] transition-colors shrink-0"
                    >
                      <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-90")} />
                    </button>
                  ) : (
                    <span className="mr-1 w-3.5 shrink-0 inline-block" />
                  )}
                  <span className="text-[#1677ff] font-mono text-xs">{item.materialCode}</span>
                </div>
              </td>
              <td className="px-3 py-1.5 text-xs text-[#262626]">{item.materialName}</td>
              <td className="px-3 py-1.5 text-xs text-[#595959] text-center">{item.specModel || "-"}</td>
              <td className="px-3 py-1.5 text-xs text-[#595959] text-center">{item.quantity}</td>
              <td className="px-3 py-1.5 text-xs text-[#595959] text-center">{item.unit}</td>
              <td className="px-3 py-1.5 text-xs text-center text-[#999]">L{item.level}</td>
            </tr>
            {isExpanded && hasChildren && (
              <BOMTreeRows
                items={children}
                childMap={childMap}
                depth={depth + 1}
                expanded={expanded}
                onToggle={onToggle}
                checked={checked}
                onCheck={onCheck}
              />
            )}
          </>
        )
      })}
    </>
  )
}

// ── BOM选择弹窗（左侧列表 + 右侧树） ─────────────────────────
function BOMPickerDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onConfirm: (record: EBOMRecord, items: BOMItem[], project: ProjectInfo | null) => void
}) {
  const [search, setSearch] = useState("")
  const [selectedRecord, setSelectedRecord] = useState<EBOMRecord | null>(null)
  const [selectedProject, setSelectedProject] = useState<ProjectInfo | null>(null)
  const [showProjectDropdown, setShowProjectDropdown] = useState(false)
  const [projectSearch, setProjectSearch] = useState("")
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [checked, setChecked] = useState<Set<string>>(new Set())

  const filtered = mockEBOMRecords.filter(r =>
    !search || r.materialCode.includes(search) || r.materialName.includes(search)
  )

  // 当前选中BOM的所有子项
  const allItems = useMemo(() =>
    selectedRecord ? mockBOMItems.filter(b =>
      // 收集所有属于该BOM树的节点（BFS从recordId出发）
      (function belongs(id: string): boolean {
        if (id === selectedRecord.id) return true
        const parent = mockBOMItems.find(x => x.id === id)
        return parent ? belongs(parent.parentId) : false
      })(b.parentId) || b.parentId === selectedRecord.id
    ) : [],
    [selectedRecord]
  )

  const childMap = useMemo(() => {
    const map = new Map<string, BOMItem[]>()
    for (const item of allItems) {
      if (!map.has(item.parentId)) map.set(item.parentId, [])
      map.get(item.parentId)!.push(item)
    }
    return map
  }, [allItems])

  const rootItems = useMemo(() =>
    selectedRecord ? (childMap.get(selectedRecord.id) ?? []) : [],
    [childMap, selectedRecord]
  )

  const allIds = useMemo(() =>
    collectAllIds(rootItems, childMap),
    [rootItems, childMap]
  )

  const allChecked = allIds.length > 0 && allIds.every(id => checked.has(id))
  const halfChecked = !allChecked && allIds.some(id => checked.has(id))

  const handleSelectRecord = (r: EBOMRecord) => {
    setSelectedRecord(r)
    setExpanded(new Set())
    setChecked(new Set())
  }

  const handleToggle = (id: string) => {
    setExpanded(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleCheck = (id: string) => {
    setChecked(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleCheckAll = () => {
    if (allChecked) {
      setChecked(new Set())
    } else {
      setChecked(new Set(allIds))
      // 展开所有
      setExpanded(new Set(allIds))
    }
  }

  const handleConfirm = () => {
    if (!selectedRecord || checked.size === 0) return
    const selectedItems = allItems.filter(b => checked.has(b.id))
    onConfirm(selectedRecord, selectedItems, selectedProject)
    onOpenChange(false)
    setSelectedRecord(null)
    setSelectedProject(null)
    setExpanded(new Set())
    setChecked(new Set())
    setSearch("")
    setProjectSearch("")
  }

  const filteredProjects = mockProjects.filter(p =>
    !projectSearch || p.projectCode.includes(projectSearch) || p.projectName.includes(projectSearch)
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="p-0 overflow-hidden flex flex-col gap-0"
        style={{ width: "960px", maxWidth: "96vw", height: "640px", maxHeight: "92vh" }}
      >
        <DialogHeader className="px-5 py-3 border-b border-[#e5e9ef] shrink-0">
          <DialogTitle className="text-sm font-medium text-[#262626]">选择BOM</DialogTitle>
        </DialogHeader>

        {/* 主体：左 + 右 */}
        <div className="flex flex-1 overflow-hidden">

          {/* ── 左侧：BOM列表 ── */}
          <div className="w-[380px] shrink-0 border-r border-[#e5e9ef] flex flex-col">
            {/* 项目选择 */}
            <div className="px-3 py-2 border-b border-[#f0f0f0] bg-[#fafafa] shrink-0">
              <div className="text-[11px] text-[#888] mb-1">关联项目（可选）</div>
              <div className="relative">
                <div
                  className={cn(
                    "h-7 text-xs px-2.5 border rounded flex items-center justify-between cursor-pointer select-none",
                    showProjectDropdown ? "border-[#4a90d9] bg-white" : "border-[#dce0e8] bg-white hover:border-[#adc8f0]"
                  )}
                  onClick={() => setShowProjectDropdown(v => !v)}
                >
                  {selectedProject ? (
                    <span className="text-[#262626] truncate">{selectedProject.projectCode} {selectedProject.projectName}</span>
                  ) : (
                    <span className="text-[#bbb]">请选择项目（可选）</span>
                  )}
                  <div className="flex items-center gap-1 shrink-0 ml-1">
                    {selectedProject && (
                      <button
                        onClick={e => { e.stopPropagation(); setSelectedProject(null) }}
                        className="text-[#ccc] hover:text-[#999]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                    <ChevronRight className={cn("h-3 w-3 text-[#aaa] transition-transform", showProjectDropdown && "rotate-90")} />
                  </div>
                </div>
                {showProjectDropdown && (
                  <div className="absolute top-8 left-0 right-0 z-50 bg-white border border-[#dce0e8] rounded shadow-lg">
                    <div className="px-2 py-1.5 border-b border-[#f0f0f0]">
                      <Input
                        value={projectSearch}
                        onChange={e => setProjectSearch(e.target.value)}
                        placeholder="搜索项目编号/名称"
                        className="h-6 text-xs border-[#dce0e8]"
                        autoFocus
                      />
                    </div>
                    <div className="max-h-44 overflow-y-auto">
                      {filteredProjects.map(p => (
                        <div
                          key={p.id}
                          className={cn(
                            "px-3 py-1.5 text-xs cursor-pointer hover:bg-[#f0f7ff] flex items-center justify-between",
                            selectedProject?.id === p.id && "bg-[#e6f4ff]"
                          )}
                          onClick={() => { setSelectedProject(p); setShowProjectDropdown(false); setProjectSearch("") }}
                        >
                          <span>
                            <span className="text-[#1677ff] font-mono mr-1.5">{p.projectCode}</span>
                            <span className="text-[#555]">{p.projectName}</span>
                          </span>
                          <span className={cn(
                            "text-[10px] px-1.5 py-0.5 rounded shrink-0 ml-2",
                            p.status === '进行中' ? "bg-blue-50 text-blue-600" :
                            p.status === '已完成' ? "bg-green-50 text-green-600" : "bg-gray-50 text-gray-500"
                          )}>{p.status}</span>
                        </div>
                      ))}
                      {filteredProjects.length === 0 && (
                        <div className="text-center py-4 text-xs text-[#bbb]">无匹配项目</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            {/* 搜索 */}
            <div className="px-3 py-2 border-b border-[#f0f0f0] bg-[#fafafa] shrink-0">
              <div className="relative">
                <Input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="物料编码/名称"
                  className="h-7 text-xs pl-7 border-[#dce0e8] w-full"
                />
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#aaa]" />
                {search && (
                  <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2">
                    <X className="h-3 w-3 text-[#aaa] hover:text-[#555]" />
                  </button>
                )}
              </div>
            </div>
            {/* 表头 */}
            <div className="grid grid-cols-[28px_1fr_60px_52px] bg-[#f5f7fa] border-b border-[#e5e9ef] text-[11px] font-medium text-[#555] px-1 py-1.5 shrink-0">
              <span />
              <span className="px-2">物料编码 / 名称</span>
              <span className="text-center">状态</span>
              <span className="text-center">过程版</span>
            </div>
            {/* 列表 */}
            <div className="flex-1 overflow-y-auto">
              {filtered.map((r, i) => {
                const statusMeta = bomStatusMap[r.bomStatus]
                return (
                  <div
                    key={r.id}
                    onClick={() => handleSelectRecord(r)}
                    className={cn(
                      "grid grid-cols-[28px_1fr_60px_52px] items-center px-1 py-1.5 cursor-pointer border-b border-[#f5f5f5] hover:bg-[#f0f7ff] transition-colors text-xs",
                      selectedRecord?.id === r.id && "bg-[#e6f4ff]"
                    )}
                  >
                    <input
                      type="radio"
                      checked={selectedRecord?.id === r.id}
                      onChange={() => handleSelectRecord(r)}
                      className="accent-[#4a90d9] mx-auto"
                    />
                    <div className="px-2 min-w-0">
                      <div className="text-[#1677ff] font-mono truncate">{r.materialCode}</div>
                      <div className="text-[#595959] truncate text-[11px]">{r.materialName}</div>
                    </div>
                    <div className="text-center">
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px]"
                        style={{ background: statusMeta.bgColor, color: statusMeta.color }}
                      >
                        {statusMeta.label}
                      </span>
                    </div>
                    <div className="text-center text-[#999] text-[11px]">{r.processVersion || "-"}</div>
                  </div>
                )
              })}
              {filtered.length === 0 && (
                <div className="text-center py-10 text-xs text-[#bbb]">暂无匹配数据</div>
              )}
            </div>
            <div className="px-3 py-1.5 border-t border-[#f0f0f0] text-[11px] text-[#999] bg-[#fafafa] shrink-0">
              共 {filtered.length} 条记录
            </div>
          </div>

          {/* ── 右侧：BOM树展开 + 复选框 ── */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {!selectedRecord ? (
              <div className="flex-1 flex items-center justify-center text-xs text-[#bbb]">
                请在左侧选择一条 BOM 记录
              </div>
            ) : (
              <>
                {/* 右侧标题栏 */}
                <div className="px-4 py-2 border-b border-[#f0f0f0] bg-[#fafafa] shrink-0 flex items-center justify-between">
                  <span className="text-xs text-[#555]">
                    <span className="text-[#1677ff] font-mono mr-1">{selectedRecord.materialCode}</span>
                    {selectedRecord.materialName}
                    <span className="ml-2 text-[#999]">— BOM层级结构</span>
                  </span>
                  <span className="text-[11px] text-[#999]">已选 <b className="text-[#4a90d9]">{checked.size}</b> 项</span>
                </div>

                {/* 树表格 */}
                <div className="flex-1 overflow-auto">
                  {rootItems.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-xs text-[#bbb]">
                      该 BOM 暂无子项数据
                    </div>
                  ) : (
                    <table className="w-full text-xs border-collapse">
                      <thead className="sticky top-0 bg-[#f5f7fa] border-b border-[#e5e9ef]">
                        <tr>
                          <th className="w-9 px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={allChecked}
                              ref={el => { if (el) el.indeterminate = halfChecked }}
                              onChange={handleCheckAll}
                              className="accent-[#4a90d9] cursor-pointer"
                            />
                          </th>
                          <th className="px-2 py-2 text-left font-medium text-[#555]">物料编码</th>
                          <th className="px-3 py-2 text-left font-medium text-[#555]">物料名称</th>
                          <th className="px-3 py-2 text-center font-medium text-[#555] w-28">规格型号</th>
                          <th className="px-3 py-2 text-center font-medium text-[#555] w-16">用量</th>
                          <th className="px-3 py-2 text-center font-medium text-[#555] w-16">单位</th>
                          <th className="px-3 py-2 text-center font-medium text-[#555] w-14">层级</th>
                        </tr>
                      </thead>
                      <tbody>
                        <BOMTreeRows
                          items={rootItems}
                          childMap={childMap}
                          depth={0}
                          expanded={expanded}
                          onToggle={handleToggle}
                          checked={checked}
                          onCheck={handleCheck}
                        />
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* 底部 */}
        <div className="px-5 py-3 border-t border-[#e5e9ef] flex items-center justify-between shrink-0 bg-white">
          <span className="text-xs text-[#999]">
            {selectedRecord
              ? `已勾选 ${checked.size} 条物料`
              : "请先在左侧选择BOM"}
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-7 px-4 text-xs border-[#dce0e8]" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              size="sm"
              className="h-7 px-4 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
              onClick={handleConfirm}
              disabled={!selectedRecord || checked.size === 0}
            >
              确定（{checked.size}）
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ── 长交期管理主弹窗 ──────────────────────────────────────────
interface LongLeadTimeDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
}

let _seq = 1
const genId = () => `llt-${_seq++}`

export function LongLeadTimeDialog({ open, onOpenChange }: LongLeadTimeDialogProps) {
  const [items, setItems] = useState<LongLeadItem[]>([])
  const [showBOMPicker, setShowBOMPicker] = useState(false)
  const [searchCode, setSearchCode] = useState("")
  const [searchName, setSearchName] = useState("")

  const handleBOMConfirm = (record: EBOMRecord, bomItems: BOMItem[]) => {
    const existingCodes = new Set(items.map(i => i.materialCode))
    const newItems: LongLeadItem[] = bomItems
      .filter(b => !existingCodes.has(b.materialCode))
      .map(b => ({
        id: genId(),
        materialCode: b.materialCode,
        materialName: b.materialName,
        unitQty: b.quantity,
        totalQty: b.quantity,
        unit: b.unit,
        specModel: b.specModel,
        sourceBOM: record.materialCode,
      }))
    setItems(prev => [...prev, ...newItems])
  }

  const handleDelete = (id: string) => setItems(prev => prev.filter(i => i.id !== id))

  const filtered = items.filter(i =>
    (!searchCode || i.materialCode.includes(searchCode)) &&
    (!searchName || i.materialName.includes(searchName))
  )

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="p-0 overflow-hidden flex flex-col gap-0"
          style={{ width: "1040px", maxWidth: "96vw", height: "700px", maxHeight: "92vh" }}
        >
          <DialogHeader className="px-5 py-3 border-b border-[#e5e9ef] shrink-0">
            <DialogTitle className="text-sm font-medium text-[#262626]">长交期管理</DialogTitle>
          </DialogHeader>

          {/* 工具栏 */}
          <div className="px-4 py-2 border-b border-[#f0f0f0] flex items-center gap-3 shrink-0 bg-[#fafafa]">
            <Button
              size="sm"
              className="h-7 px-3 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
              onClick={() => setShowBOMPicker(true)}
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              选择BOM
            </Button>
            <div className="h-4 w-px bg-[#e5e9ef]" />
            <div className="flex items-center gap-2 text-xs text-[#555]">
              <span>物料编码：</span>
              <Input value={searchCode} onChange={e => setSearchCode(e.target.value)} placeholder="请输入" className="h-6 w-28 text-xs border-[#dce0e8]" />
              <span>物料名称：</span>
              <Input value={searchName} onChange={e => setSearchName(e.target.value)} placeholder="请输入" className="h-6 w-28 text-xs border-[#dce0e8]" />
              {(searchCode || searchName) && (
                <button onClick={() => { setSearchCode(""); setSearchName("") }} className="text-[#999] flex items-center gap-0.5 hover:text-[#555]">
                  <X className="h-3 w-3" />清空
                </button>
              )}
            </div>
          </div>

          {/* 表格 */}
          <div className="flex-1 overflow-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-[#f5f7fa] border-b border-[#e5e9ef]">
                <tr>
                  <th className="w-8 px-3 py-2 text-center font-medium text-[#555] border-r border-[#eff0f2]">序号</th>
                  <th className="px-3 py-2 text-left font-medium text-[#555] border-r border-[#eff0f2]">物料编码</th>
                  <th className="px-3 py-2 text-left font-medium text-[#555] border-r border-[#eff0f2]">物料名称</th>
                  <th className="px-3 py-2 text-left font-medium text-[#555] border-r border-[#eff0f2]">规格型号</th>
                  <th className="w-24 px-3 py-2 text-center font-medium text-[#555] border-r border-[#eff0f2]">单位用量</th>
                  <th className="w-24 px-3 py-2 text-center font-medium text-[#555] border-r border-[#eff0f2]">层级总用量</th>
                  <th className="w-14 px-3 py-2 text-center font-medium text-[#555] border-r border-[#eff0f2]">单位</th>
                  <th className="w-32 px-3 py-2 text-left font-medium text-[#555] border-r border-[#eff0f2]">来源BOM</th>
                  <th className="w-14 px-3 py-2 text-center font-medium text-[#555]">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="text-center py-16 text-[#bbb]">
                      暂无数据，请点击「选择BOM」导入物料
                    </td>
                  </tr>
                )}
                {filtered.map((item, idx) => (
                  <tr key={item.id} className={cn("border-b border-[#f5f5f5] hover:bg-[#fafafa]", idx % 2 === 1 && "bg-[#fafbfc]")}>
                    <td className="px-3 py-2 text-center text-[#aaa] border-r border-[#eff0f2]">{idx + 1}</td>
                    <td className="px-3 py-2 border-r border-[#eff0f2]"><span className="text-[#1677ff] font-mono">{item.materialCode}</span></td>
                    <td className="px-3 py-2 text-[#262626] border-r border-[#eff0f2]">{item.materialName}</td>
                    <td className="px-3 py-2 text-[#595959] border-r border-[#eff0f2]">{item.specModel || "-"}</td>
                    <td className="px-3 py-2 text-center text-[#595959] border-r border-[#eff0f2]">{item.unitQty}</td>
                    <td className="px-3 py-2 text-center text-[#595959] border-r border-[#eff0f2]">{item.totalQty}</td>
                    <td className="px-3 py-2 text-center text-[#595959] border-r border-[#eff0f2]">{item.unit}</td>
                    <td className="px-3 py-2 text-[#999] font-mono text-[11px] border-r border-[#eff0f2]">{item.sourceBOM}</td>
                    <td className="px-3 py-2 text-center">
                      <button onClick={() => handleDelete(item.id)} className="text-[#ccc] hover:text-red-500 transition-colors">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 底部 */}
          <div className="px-5 py-3 border-t border-[#e5e9ef] flex items-center justify-between shrink-0 bg-white">
            <span className="text-xs text-[#999]">共 {filtered.length} 条记录</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="h-7 px-4 text-xs border-[#dce0e8]" onClick={() => onOpenChange(false)}>关闭</Button>
              <Button size="sm" className="h-7 px-4 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white">保存</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <BOMPickerDialog open={showBOMPicker} onOpenChange={setShowBOMPicker} onConfirm={handleBOMConfirm} />
    </>
  )
}

// ── 数据结构：批次 & 项目 ─────────────────────────────────────
interface LongLeadBatch {
  id: string
  batchNo: number          // 第几批次（1=第一次下，2=第二次下…）
  sourceBOM: EBOMRecord
  items: LongLeadItem[]
  createdAt: string        // 下单时间
  remark: string
}

interface ProjectLongLead {
  id: string
  project: ProjectInfo
  batches: LongLeadBatch[]
}

// 批次差异标记
type DiffStatus = 'added' | 'removed' | 'changed' | 'same'
interface DiffItem extends LongLeadItem {
  diffStatus: DiffStatus
  prevQty?: number
}

function computeDiff(prev: LongLeadItem[], curr: LongLeadItem[]): DiffItem[] {
  const prevMap = new Map(prev.map(i => [i.materialCode, i]))
  const currMap = new Map(curr.map(i => [i.materialCode, i]))
  const result: DiffItem[] = []

  for (const item of curr) {
    const p = prevMap.get(item.materialCode)
    if (!p) {
      result.push({ ...item, diffStatus: 'added' })
    } else if (p.unitQty !== item.unitQty) {
      result.push({ ...item, diffStatus: 'changed', prevQty: p.unitQty })
    } else {
      result.push({ ...item, diffStatus: 'same' })
    }
  }
  for (const item of prev) {
    if (!currMap.has(item.materialCode)) {
      result.push({ ...item, diffStatus: 'removed' })
    }
  }
  return result
}

const DIFF_META: Record<DiffStatus, { label: string; bg: string; text: string; dot: string }> = {
  added:   { label: '新增', bg: '#f6ffed', text: '#52c41a', dot: '#52c41a' },
  removed: { label: '移除', bg: '#fff1f0', text: '#ff4d4f', dot: '#ff4d4f' },
  changed: { label: '变量', bg: '#fffbe6', text: '#d46b08', dot: '#faad14' },
  same:    { label: '',     bg: 'transparent', text: '#595959', dot: '#d9d9d9' },
}

// mock 初始数据，展示第一次/第二次下单对比效果
const MOCK_PROJECTS: ProjectLongLead[] = [
  {
    id: 'pl-1',
    project: mockProjects[0],
    batches: [
      {
        id: 'b-1-1', batchNo: 1,
        sourceBOM: { id: 'b1', materialCode: 'KCE-101-A', materialName: 'KCE101定位吸盘总成', bomStatus: 'released', isEffective: true, checkoutBy: '张工', checkoutStatus: 'checked-in', erpVersion: 'V2.0', revisionVersion: 'R2', processVersion: 'P1', specModel: 'KCE-101-A', brand: '', material: '', surfaceTreatment: '', heatTreatment: '', oldMaterialCode: '', createDate: '2024-01-10', updateDate: '2024-01-10', remark: '' },
        items: [
          { id: 'i1', materialCode: 'CHIP-MCU-01', materialName: 'MCU主控芯片', unitQty: 2, totalQty: 2, unit: '片', specModel: 'STM32F103', sourceBOM: 'KCE-101-A' },
          { id: 'i2', materialCode: 'CAP-100UF',   materialName: '电容 100μF',  unitQty: 10, totalQty: 10, unit: '个', specModel: '16V SMD',   sourceBOM: 'KCE-101-A' },
          { id: 'i3', materialCode: 'RES-10K',     materialName: '电阻 10kΩ',   unitQty: 20, totalQty: 20, unit: '个', specModel: '0402 1%',   sourceBOM: 'KCE-101-A' },
        ],
        createdAt: '2024-02-15',
        remark: '首批长交期物料锁定',
      },
      {
        id: 'b-1-2', batchNo: 2,
        sourceBOM: { id: 'b1', materialCode: 'KCE-101-A', materialName: 'KCE101定位吸盘总成', bomStatus: 'released', isEffective: true, checkoutBy: '张工', checkoutStatus: 'checked-in', erpVersion: 'V2.1', revisionVersion: 'R3', processVersion: 'P1', specModel: 'KCE-101-A', brand: '', material: '', surfaceTreatment: '', heatTreatment: '', oldMaterialCode: '', createDate: '2024-01-10', updateDate: '2024-04-01', remark: '' },
        items: [
          { id: 'i4', materialCode: 'CHIP-MCU-01', materialName: 'MCU主控芯片', unitQty: 2,  totalQty: 2,  unit: '片', specModel: 'STM32F103', sourceBOM: 'KCE-101-A' },
          { id: 'i5', materialCode: 'CAP-100UF',   materialName: '电容 100μF',  unitQty: 15, totalQty: 15, unit: '个', specModel: '16V SMD',   sourceBOM: 'KCE-101-A' },
          { id: 'i6', materialCode: 'FPGA-XC7A',   materialName: 'FPGA芯片',    unitQty: 1,  totalQty: 1,  unit: '片', specModel: 'XC7A35T',   sourceBOM: 'KCE-101-A' },
        ],
        createdAt: '2024-04-20',
        remark: '二期追加，电阻删除改用贴片，新增FPGA',
      },
    ],
  },
  {
    id: 'pl-2',
    project: mockProjects[1],
    batches: [
      {
        id: 'b-2-1', batchNo: 1,
        sourceBOM: { id: 'b2', materialCode: 'AT197-T2-MB', materialName: 'AT197主板模块', bomStatus: 'released', isEffective: true, checkoutBy: '李工', checkoutStatus: 'checked-in', erpVersion: 'V1.0', revisionVersion: 'R1', processVersion: 'P2', specModel: 'AT197-T2', brand: '', material: '', surfaceTreatment: '', heatTreatment: '', oldMaterialCode: '', createDate: '2024-03-01', updateDate: '2024-03-01', remark: '' },
        items: [
          { id: 'j1', materialCode: 'CPU-ARM-A9',  materialName: 'ARM A9处理器',  unitQty: 1, totalQty: 1, unit: '片', specModel: 'Cortex-A9', sourceBOM: 'AT197-T2-MB' },
          { id: 'j2', materialCode: 'DDR-4G-LPDDR', materialName: 'LPDDR4内存颗粒', unitQty: 4, totalQty: 4, unit: '片', specModel: '4G LPDDR4', sourceBOM: 'AT197-T2-MB' },
        ],
        createdAt: '2024-03-15',
        remark: '首批下单',
      },
    ],
  },
]

// ── 批次标签颜色 ──────────────────────────────────────────────
const BATCH_COLORS = [
  { bg: '#e6f4ff', border: '#91caff', text: '#1677ff' },
  { bg: '#f6ffed', border: '#b7eb8f', text: '#389e0d' },
  { bg: '#fff7e6', border: '#ffd591', text: '#d46b08' },
  { bg: '#f9f0ff', border: '#d3adf7', text: '#722ed1' },
  { bg: '#fff1f0', border: '#ffa39e', text: '#cf1322' },
]

function projectStatusMeta(status: string) {
  if (status === '进行中') return { bg: '#e6f4ff', color: '#1677ff' }
  if (status === '已完成') return { bg: '#f6ffed', color: '#52c41a' }
  if (status === '计划中') return { bg: '#fff7e6', color: '#d46b08' }
  return { bg: '#f5f5f5', color: '#8c8c8c' }
}

// ── 批次物料表格（纯展示） ────────────────────────────────────
function BatchMaterialTable({
  batch,
  onDeleteItem,
}: {
  batch: LongLeadBatch
  onDeleteItem: (itemId: string) => void
}) {
  return (
    <table className="w-full text-xs border-collapse">
      <thead>
        <tr className="bg-[#fafbfc] border-b border-[#f0f0f0]">
          <th className="w-7 px-3 py-2 text-center font-medium text-[#888] border-r border-[#f0f0f0]">#</th>
          <th className="px-3 py-2 text-left font-medium text-[#555] border-r border-[#f0f0f0]">物料编码</th>
          <th className="px-3 py-2 text-left font-medium text-[#555] border-r border-[#f0f0f0]">物料名称</th>
          <th className="px-3 py-2 text-left font-medium text-[#555] border-r border-[#f0f0f0]">规格型号</th>
          <th className="w-20 px-3 py-2 text-center font-medium text-[#555] border-r border-[#f0f0f0]">单位用量</th>
          <th className="w-12 px-3 py-2 text-center font-medium text-[#555] border-r border-[#f0f0f0]">单位</th>
          <th className="w-8 px-3 py-2 text-center font-medium text-[#555]">操作</th>
        </tr>
      </thead>
      <tbody>
        {batch.items.length === 0 ? (
          <tr><td colSpan={7} className="py-6 text-center text-[#bbb]">暂无物料</td></tr>
        ) : batch.items.map((item, idx) => (
          <tr
            key={item.id}
            className={cn("border-b border-[#f5f5f5] hover:bg-[#fafafa] transition-colors", idx % 2 === 1 && "bg-[#fafbfc]")}
          >
            <td className="px-3 py-2 text-center text-[#aaa] border-r border-[#f0f0f0]">{idx + 1}</td>
            <td className="px-3 py-2 border-r border-[#f0f0f0]">
              <span className="font-mono text-[#1677ff]">{item.materialCode}</span>
            </td>
            <td className="px-3 py-2 text-[#262626] border-r border-[#f0f0f0]">{item.materialName}</td>
            <td className="px-3 py-2 text-[#595959] border-r border-[#f0f0f0]">{item.specModel || "-"}</td>
            <td className="px-3 py-2 text-center text-[#595959] border-r border-[#f0f0f0]">{item.unitQty}</td>
            <td className="px-3 py-2 text-center text-[#595959] border-r border-[#f0f0f0]">{item.unit}</td>
            <td className="px-3 py-2 text-center">
              <button onClick={() => onDeleteItem(item.id)} className="text-[#d9d9d9] hover:text-red-400 transition-colors">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ── 长交期管理独立页面（项目维度） ───────────────────────────────
export function LongLeadTimePage() {
  const [projects, setProjects] = useState<ProjectLongLead[]>(MOCK_PROJECTS)
  const [selectedProjectId, setSelectedProjectId] = useState<string>(MOCK_PROJECTS[0].id)
  const [showBOMPicker, setShowBOMPicker] = useState(false)
  const [expandedBatches, setExpandedBatches] = useState<Set<string>>(new Set(['b-1-1', 'b-1-2', 'b-2-1']))
  const [showAddProjectPicker, setShowAddProjectPicker] = useState(false)
  const [searchProject, setSearchProject] = useState("")

  const selectedProject = projects.find(p => p.id === selectedProjectId) ?? null

  const filteredProjects = useMemo(() =>
    projects.filter(p =>
      p.project.projectName.includes(searchProject) ||
      p.project.projectCode.includes(searchProject)
    ), [projects, searchProject])

  const handleBOMConfirm = (record: EBOMRecord, bomItems: BOMItem[], project: ProjectInfo | null) => {
    if (!selectedProject || !project) return
    const nextBatchNo = (selectedProject.batches.length ?? 0) + 1
    const newBatch: LongLeadBatch = {
      id: `b-${selectedProjectId}-${Date.now()}`,
      batchNo: nextBatchNo,
      sourceBOM: record,
      items: bomItems.map(b => ({
        id: `llt-${Date.now()}-${Math.random()}`,
        materialCode: b.materialCode,
        materialName: b.materialName,
        unitQty: b.quantity,
        totalQty: b.quantity,
        unit: b.unit,
        specModel: b.specModel,
        sourceBOM: record.materialCode,
      })),
      createdAt: new Date().toLocaleDateString('zh-CN'),
      remark: '',
    }
    setProjects(prev => prev.map(p =>
      p.id === selectedProjectId
        ? { ...p, batches: [...p.batches, newBatch] }
        : p
    ))
    setExpandedBatches(prev => new Set([...prev, newBatch.id]))
  }

  const handleAddProject = (project: ProjectInfo) => {
    if (projects.find(p => p.project.id === project.id)) {
      setSelectedProjectId(projects.find(p => p.project.id === project.id)!.id)
      return
    }
    const newPL: ProjectLongLead = { id: `pl-${Date.now()}`, project, batches: [] }
    setProjects(prev => [...prev, newPL])
    setSelectedProjectId(newPL.id)
    setShowAddProjectPicker(false)
  }

  const handleDeleteBatch = (batchId: string) =>
    setProjects(prev => prev.map(p =>
      p.id === selectedProjectId
        ? { ...p, batches: p.batches.filter(b => b.id !== batchId) }
        : p
    ))

  const handleDeleteItem = (batchId: string, itemId: string) =>
    setProjects(prev => prev.map(p =>
      p.id === selectedProjectId
        ? { ...p, batches: p.batches.map(b => b.id === batchId ? { ...b, items: b.items.filter(i => i.id !== itemId) } : b) }
        : p
    ))

  const toggleBatch = (id: string) =>
    setExpandedBatches(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  return (
    <>
      <div className="flex h-full bg-[#f5f7fa] overflow-hidden">

        {/* ── 左侧：项目列表面板 ──────────────────────────────── */}
        <div className="w-64 shrink-0 flex flex-col bg-white border-r border-[#e5e9ef]">
          {/* 面板头 */}
          <div className="px-4 py-3 border-b border-[#f0f0f0]">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-[#262626]">项目列表</span>
              <button
                onClick={() => setShowAddProjectPicker(true)}
                className="flex items-center gap-1 text-[11px] text-[#1677ff] hover:text-[#0958d9] transition-colors"
              >
                <Plus className="h-3 w-3" />新增项目
              </button>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-[#bfbfbf]" />
              <input
                value={searchProject}
                onChange={e => setSearchProject(e.target.value)}
                placeholder="搜索项目..."
                className="w-full h-7 pl-7 pr-3 text-xs border border-[#e8e8e8] rounded outline-none focus:border-[#1677ff] bg-[#fafafa]"
              />
            </div>
          </div>

          {/* 项目列 */}
          <div className="flex-1 overflow-y-auto py-1">
            {filteredProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#bbb]">
                <p className="text-xs">暂无项目</p>
                <p className="text-[11px] mt-1">点击上方「新增项目」</p>
              </div>
            ) : filteredProjects.map(pl => {
              const isActive = pl.id === selectedProjectId
              const sm = projectStatusMeta(pl.project.status)
              return (
                <button
                  key={pl.id}
                  onClick={() => setSelectedProjectId(pl.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 border-b border-[#f5f5f5] transition-colors",
                    isActive ? "bg-[#e6f4ff] border-l-2 border-l-[#1677ff]" : "hover:bg-[#f5f7fa] border-l-2 border-l-transparent"
                  )}
                >
                  <div className="flex items-center justify-between mb-1 gap-1">
                    <span className={cn("text-xs font-mono truncate", isActive ? "text-[#1677ff] font-semibold" : "text-[#595959]")}>
                      {pl.project.projectCode}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded shrink-0 whitespace-nowrap"
                      style={{ background: sm.bg, color: sm.color }}>
                      {pl.project.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#262626] truncate mb-1">{pl.project.projectName}</div>
                  <div className="flex items-center gap-2 text-[10px] text-[#aaa]">
                    <span>{pl.batches.length} 批次</span>
                    <span>·</span>
                    <span>{pl.batches.reduce((s, b) => s + b.items.length, 0)} 项物料</span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── 右侧：批次详情区 ─────────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {!selectedProject ? (
            <div className="flex-1 flex items-center justify-center text-[#bbb]">
              <div className="text-center">
                <div className="text-4xl mb-3 text-[#e0e0e0]">
                  <svg width="56" height="56" viewBox="0 0 56 56" fill="none" className="mx-auto">
                    <rect x="8" y="8" width="40" height="40" rx="6" fill="#f0f0f0" />
                    <rect x="16" y="20" width="24" height="2.5" rx="1.25" fill="#d0d0d0" />
                    <rect x="16" y="26" width="18" height="2.5" rx="1.25" fill="#d0d0d0" />
                    <rect x="16" y="32" width="20" height="2.5" rx="1.25" fill="#d0d0d0" />
                  </svg>
                </div>
                <p className="text-sm">请在左侧选择项目</p>
              </div>
            </div>
          ) : (
            <>
              {/* 右侧顶栏：项目信息 + 操作 */}
              <div className="bg-white border-b border-[#e5e9ef] px-5 py-3 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4 min-w-0">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-mono font-semibold text-[#1677ff]">{selectedProject.project.projectCode}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded"
                        style={projectStatusMeta(selectedProject.project.status)}>
                        {selectedProject.project.status}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[#262626]">{selectedProject.project.projectName}</div>
                  </div>
                  <div className="w-px h-8 bg-[#f0f0f0]" />
                  <div className="flex items-center gap-4 text-[11px] text-[#8c8c8c]">
                    <span>{selectedProject.project.projectType}</span>
                    <span>{selectedProject.project.department}</span>
                    <span>负责人：{selectedProject.project.manager}</span>
                    <span>{selectedProject.project.startDate} ~ {selectedProject.project.endDate}</span>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="h-8 px-4 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white shrink-0"
                  onClick={() => setShowBOMPicker(true)}
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  新增批次
                </Button>
              </div>

              {/* 批次时间轴内容区 */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {selectedProject.batches.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-[#bbb]">
                    <p className="text-sm">该项目暂无长交期批次</p>
                    <p className="text-xs mt-1">点击右上角「新增批次」选择BOM下单</p>
                  </div>
                ) : (
                  <div className="relative">
                    {/* 时间轴竖线 */}
                    <div className="absolute left-[22px] top-5 bottom-5 w-px bg-[#e5e9ef]" />

                    <div className="space-y-4">
                      {selectedProject.batches.map((batch) => {
                        const isExpanded = expandedBatches.has(batch.id)
                        const bc = BATCH_COLORS[(batch.batchNo - 1) % BATCH_COLORS.length]
                        const bsm = bomStatusMap[batch.sourceBOM.bomStatus]

                        return (
                          <div key={batch.id} className="flex gap-4">
                            {/* 时间轴节点 */}
                            <div className="flex flex-col items-center shrink-0 pt-3.5">
                              <div
                                className="w-11 h-11 rounded-full flex items-center justify-center text-[11px] font-bold border-2 z-10 shrink-0"
                                style={{ background: bc.bg, borderColor: bc.border, color: bc.text }}
                              >
                                第{batch.batchNo}次
                              </div>
                            </div>

                            {/* 批次卡片 */}
                            <div className="flex-1 bg-white rounded-xl border border-[#e5e9ef] overflow-hidden shadow-sm min-w-0">
                              {/* 批次卡片头 */}
                              <div className="px-4 py-3 border-b border-[#f0f0f0] flex items-start justify-between gap-3">
                                <div className="flex items-start gap-4 min-w-0 flex-1">
                                  {/* 批次时间和来源BOM */}
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span
                                        className="text-[10px] px-2 py-0.5 rounded font-medium border"
                                        style={{ background: bc.bg, color: bc.text, borderColor: bc.border }}
                                      >
                                        第 {batch.batchNo} 批次
                                      </span>
                                      <span className="text-[11px] text-[#8c8c8c]">下单时间：{batch.createdAt}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-mono text-[#1677ff]">{batch.sourceBOM.materialCode}</span>
                                      <span className="text-xs text-[#262626]">{batch.sourceBOM.materialName}</span>
                                      <span
                                        className="text-[10px] px-1.5 py-0.5 rounded"
                                        style={{ background: bsm.bgColor, color: bsm.color }}
                                      >
                                        {bsm.label}
                                      </span>
                                      <span className="text-[11px] text-[#aaa]">版本：{batch.sourceBOM.revisionVersion}</span>
                                    </div>
                                    {batch.remark && (
                                      <div className="text-[11px] text-[#8c8c8c] mt-1">{batch.remark}</div>
                                    )}
                                  </div>


                                </div>

                                {/* 操作 */}
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="text-[11px] text-[#aaa]">{batch.items.length} 项物料</span>
                                  <button
                                    onClick={() => toggleBatch(batch.id)}
                                    className="flex items-center gap-1 text-[11px] text-[#4a90d9] hover:text-[#1677ff]"
                                  >
                                    <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-90")} />
                                    {isExpanded ? "收起" : "展开"}
                                  </button>
                                  <button onClick={() => handleDeleteBatch(batch.id)} className="text-[#d9d9d9] hover:text-red-400 transition-colors">
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* 物料表格 */}
                              {isExpanded && (
                                <BatchMaterialTable
                                  batch={batch}
                                  onDeleteItem={(itemId) => handleDeleteItem(batch.id, itemId)}
                                />
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 添加项目选择器（复用现有项目列表） */}
      {showAddProjectPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-xl shadow-xl w-96 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#f0f0f0]">
              <span className="text-sm font-semibold text-[#262626]">选择项目</span>
              <button onClick={() => setShowAddProjectPicker(false)} className="text-[#aaa] hover:text-[#555]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {mockProjects.map(project => {
                const sm = projectStatusMeta(project.status)
                const alreadyAdded = !!projects.find(p => p.project.id === project.id)
                return (
                  <button
                    key={project.id}
                    onClick={() => handleAddProject(project)}
                    className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[#f5f7fa] transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-mono text-[#1677ff]">{project.projectCode}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: sm.bg, color: sm.color }}>
                          {project.status}
                        </span>
                        {alreadyAdded && <span className="text-[10px] text-[#aaa]">已添加</span>}
                      </div>
                      <div className="text-xs text-[#262626] truncate">{project.projectName}</div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 text-[#d9d9d9] shrink-0" />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      <BOMPickerDialog open={showBOMPicker} onOpenChange={setShowBOMPicker} onConfirm={handleBOMConfirm} />
    </>
  )
}
