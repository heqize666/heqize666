"use client"

import { useState, useMemo } from "react"
import {
  ChevronRight, Search, Shield, Eye, EyeOff, Edit3,
  Building2, Users, CheckCircle2, Save, RotateCcw,
  Info, Lock, ChevronDown, X, Plus, CheckSquare, Square,
  FolderOpen, Folder, Package, AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { mockBOMItems, bomStatusMap } from "@/lib/ebom-types"

// ── 权限类型 ──────────────────────────────────────────────────
type PermLevel = 'editable' | 'viewable' | 'hidden'

const PERM_CONFIG: Record<PermLevel, {
  label: string; color: string; bg: string; border: string; icon: React.ReactNode
}> = {
  editable: { label: '可修改', color: '#1677ff', bg: '#e6f4ff', border: '#91caff', icon: <Edit3 className="h-3 w-3" /> },
  viewable: { label: '可预览', color: '#52c41a', bg: '#f6ffed', border: '#b7eb8f', icon: <Eye className="h-3 w-3" /> },
  hidden:   { label: '不可见', color: '#ff4d4f', bg: '#fff1f0', border: '#ffa39e', icon: <EyeOff className="h-3 w-3" /> },
}

// ── 组织树 ────────────────────────────────────────────────────
interface OrgNode {
  id: string
  name: string
  type: 'company' | 'dept'
  memberCount: number
  children?: OrgNode[]
}

const DEPTS: OrgNode[] = [
  { id: 'dept-pv', name: '光伏事业部',     type: 'dept', memberCount: 45 },
  { id: 'dept-sp', name: '特材事业部',     type: 'dept', memberCount: 38 },
  { id: 'dept-sm', name: '智能制造事业部', type: 'dept', memberCount: 52 },
  { id: 'dept-jw', name: '经纬事业部',     type: 'dept', memberCount: 31 },
]

const ORG_TREE: OrgNode[] = [{
  id: 'org-root', name: '拉普拉斯', type: 'company', memberCount: 166,
  children: [
    { id: 'dept-pv', name: '光伏事业部',     type: 'dept', memberCount: 45 },
    { id: 'dept-sp', name: '特材事业部',     type: 'dept', memberCount: 38 },
    { id: 'dept-sm', name: '智能制造事业部', type: 'dept', memberCount: 52 },
    { id: 'dept-jw', name: '经纬事业部',     type: 'dept', memberCount: 31 },
  ],
}]

function getDeptIdOf(orgId: string): string | null {
  if (orgId === 'org-root') return null
  return DEPTS.find(d => d.id === orgId)?.id ?? null
}

// ── 项目 + EBOM 数据模型 ──────────────────────────────────────
interface BomChild {
  id: string
  materialCode: string
  materialName: string
  quantity: number
  unit: string
  specModel: string
}

interface EBOMNode {
  id: string
  materialCode: string
  materialName: string
  bomStatus: string
  processVersion: string
  revisionVersion: string
  createDate: string
  children: BomChild[]
}

interface ProjectNode {
  id: string
  projectCode: string
  projectName: string
  department: string
  manager: string
  status: string
  eboms: EBOMNode[]
}

// mock 数据：项目 → EBOM → 批次子项
const PROJECT_DATA: ProjectNode[] = [
  {
    id: 'p1', projectCode: 'PRJ-2024-001', projectName: 'KCE101定位吸盘改进项目',
    department: '光伏事业部', manager: '张工', status: '进行中',
    eboms: [
      {
        id: 'e1', materialCode: '1401021120', materialName: 'KCE101定位吸盘总成',
        bomStatus: 'pending', processVersion: 'V6.0', revisionVersion: 'V01', createDate: '2024-01-14',
        children: mockBOMItems.filter(b => b.parentId === '2').slice(0, 5).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
      {
        id: 'e2', materialCode: '1401023980', materialName: 'KCE101-C-T2上机架',
        bomStatus: 'released', processVersion: 'V8.0', revisionVersion: 'V03', createDate: '2024-01-10',
        children: mockBOMItems.filter(b => b.parentId === '6').slice(0, 4).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
    ],
  },
  {
    id: 'p2', projectCode: 'PRJ-2024-002', projectName: 'AT197-T2镜像操作系统升级',
    department: '智能制造事业部', manager: '李工', status: '进行中',
    eboms: [
      {
        id: 'e3', materialCode: '1401020742', materialName: 'AT197-T2镜像操作系统主体',
        bomStatus: 'released', processVersion: 'V8.0', revisionVersion: 'V02', createDate: '2024-01-09',
        children: mockBOMItems.filter(b => b.parentId === '7').slice(0, 6).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
      {
        id: 'e4', materialCode: '1401020741', materialName: 'AT197-T2门吸组件',
        bomStatus: 'released', processVersion: 'V5.0', revisionVersion: 'V01', createDate: '2024-01-08',
        children: mockBOMItems.filter(b => b.parentId === '8').slice(0, 3).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
    ],
  },
  {
    id: 'p3', projectCode: 'PRJ-2024-003', projectName: '1350-400炉体结构优化',
    department: '特材事业部', manager: '王工', status: '计划中',
    eboms: [
      {
        id: 'e5', materialCode: '1401130111', materialName: '测试变更BOM展开炉体组件',
        bomStatus: 'pending', processVersion: 'V9.0', revisionVersion: 'V03', createDate: '2024-01-15',
        children: mockBOMItems.filter(b => b.parentId === '1').slice(0, 4).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
    ],
  },
  {
    id: 'p4', projectCode: 'PRJ-2024-004', projectName: 'KCE101-C-T2上机架改版',
    department: '光伏事业部', manager: '陈工', status: '进行中',
    eboms: [
      {
        id: 'e6', materialCode: '1105016807', materialName: '变更BOM展开标准件',
        bomStatus: 'released', processVersion: 'V1.5', revisionVersion: 'V01', createDate: '2024-01-11',
        children: mockBOMItems.filter(b => b.parentId === '5').slice(0, 5).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
    ],
  },
  {
    id: 'p5', projectCode: 'PRJ-2024-005', projectName: '新产品零件族BOM整合',
    department: '经纬事业部', manager: '周工', status: '计划中',
    eboms: [
      {
        id: 'e7', materialCode: '1201022021', materialName: '测试未发布结构件总成',
        bomStatus: 'created', processVersion: 'V1.0', revisionVersion: '', createDate: '2024-01-13',
        children: mockBOMItems.filter(b => b.parentId === '3').slice(0, 3).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
      {
        id: 'e8', materialCode: '1105016809', materialName: '变更成品BOM驳回版',
        bomStatus: 'rejected', processVersion: 'V1.1', revisionVersion: '', createDate: '2024-01-12',
        children: mockBOMItems.filter(b => b.parentId === '4').slice(0, 4).map(b => ({
          id: b.id, materialCode: b.materialCode, materialName: b.materialName,
          quantity: b.quantity, unit: b.unit, specModel: b.specModel,
        })),
      },
    ],
  },
]

// 初始数据（组件内用 state 管理以支持动态添加）
const INITIAL_PROJECT_DATA = PROJECT_DATA

// 所有批次子项 id（权限粒度在子项级别）
const ALL_CHILD_IDS = INITIAL_PROJECT_DATA.flatMap(p => p.eboms.flatMap(e => e.children.map(c => c.id)))

// 权限 map key: `${orgId}::${childId}`
type PermMap = Record<string, PermLevel>
// 分配: childId -> Set<deptId>
type Assignment = Record<string, Set<string>>

// 状态角标
const projectStatusMap: Record<string, { label: string; color: string; bg: string }> = {
  '进行中': { label: '进行中', color: '#1677ff', bg: '#e6f4ff' },
  '计划中': { label: '计划中', color: '#fa8c16', bg: '#fff7e6' },
  '已完成': { label: '已完成', color: '#52c41a', bg: '#f6ffed' },
}

// ── 主组件 ───────────────────────────────────────────────────
// 添加物料弹窗的表单数据
interface AddMaterialForm {
  projectCode: string
  projectName: string
  materialCode: string
  materialName: string
  specModel: string
  quantity: string
  unit: string
}

const FORM_INIT: AddMaterialForm = {
  projectCode: '', projectName: '', materialCode: '',
  materialName: '', specModel: '', quantity: '1', unit: 'PCS',
}

export function BomPermissionPage() {
  const [orgSearch, setOrgSearch] = useState("")
  const [expandedOrgs, setExpandedOrgs] = useState<Set<string>>(new Set(['org-root']))
  const [selectedOrg, setSelectedOrg] = useState<OrgNode | null>(null)

  // 动态项目数据（支持添加物料后合并）
  const [projects, setProjects] = useState<ProjectNode[]>(INITIAL_PROJECT_DATA)

  // 展开状态：项目卡片 & EBOM行
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(
    new Set(INITIAL_PROJECT_DATA.map(p => p.id))
  )
  const [expandedEBOMs, setExpandedEBOMs] = useState<Set<string>>(
    new Set(INITIAL_PROJECT_DATA.flatMap(p => p.eboms.map(e => e.id)))
  )

  // 添加物料弹窗
  const [showAddModal, setShowAddModal] = useState(false)
  const [addForm, setAddForm] = useState<AddMaterialForm>(FORM_INIT)
  const [formErrors, setFormErrors] = useState<Partial<AddMaterialForm>>({})

  // 当前选中项目对应的已有项目信息（用于判断是否合并）
  const existingProject = useMemo(
    () => projects.find(p => p.projectCode === addForm.projectCode),
    [projects, addForm.projectCode]
  )

  const [permMap, setPermMap] = useState<PermMap>({})
  const [assignment, setAssignment] = useState<Assignment>(() => {
    const init: Assignment = {}
    ALL_CHILD_IDS.forEach(id => { init[id] = new Set() })
    return init
  })

  const [savedOrgs, setSavedOrgs] = useState<Set<string>>(new Set())
  const [dirtyOrgs, setDirtyOrgs] = useState<Set<string>>(new Set())

  // 集团视角批量勾选（选子项 id）
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set())
  const [batchDepts, setBatchDepts] = useState<Set<string>>(new Set())

  const [projectSearch, setProjectSearch] = useState("")

  const isRoot = selectedOrg?.id === 'org-root'
  const selectedDeptId = selectedOrg ? getDeptIdOf(selectedOrg.id) : null

  // 当前视角可见的项目列表（使用动态 projects state，自动去重合并）
  const visibleProjects = useMemo(() => {
    if (!selectedOrg) return []

    const filtered = projects.filter(p =>
      !projectSearch || p.projectName.includes(projectSearch) || p.projectCode.includes(projectSearch)
    )

    if (isRoot) return filtered
    if (!selectedDeptId) return []

    return filtered.map(project => ({
      ...project,
      eboms: project.eboms.map(ebom => ({
        ...ebom,
        children: ebom.children.filter(c => assignment[c.id]?.has(selectedDeptId)),
      })).filter(ebom => ebom.children.length > 0),
    })).filter(p => p.eboms.length > 0)
  }, [selectedOrg, isRoot, selectedDeptId, assignment, projectSearch, projects])

  // 初始化事业部权限（首次选中时为已分配子项默认可修改）
  const handleSelectOrg = (node: OrgNode) => {
    setSelectedOrg(node)
    setPermMap(prev => {
      const updates: PermMap = {}
      ALL_CHILD_IDS.forEach(childId => {
        const key = `${node.id}::${childId}`
        if (!(key in prev)) updates[key] = 'editable'
      })
      return Object.keys(updates).length > 0 ? { ...prev, ...updates } : prev
    })
  }

  const getPerm = (childId: string): PermLevel => {
    if (!selectedOrg) return 'editable'
    return permMap[`${selectedOrg.id}::${childId}`] ?? 'editable'
  }

  const setPerm = (childId: string, perm: PermLevel) => {
    if (!selectedOrg) return
    setPermMap(prev => ({ ...prev, [`${selectedOrg.id}::${childId}`]: perm }))
    setDirtyOrgs(prev => new Set([...prev, selectedOrg.id]))
  }

  // 集团：单个子项切换分配给某事业部
  const toggleAssign = (childId: string, deptId: string) => {
    const isAdding = !(assignment[childId]?.has(deptId) ?? false)
    setAssignment(prev => {
      const next = { ...prev }
      const cur = new Set(prev[childId] ?? [])
      isAdding ? cur.add(deptId) : cur.delete(deptId)
      next[childId] = cur
      return next
    })
    if (isAdding) {
      setPermMap(pm => {
        const key = `${deptId}::${childId}`
        return key in pm ? pm : { ...pm, [key]: 'editable' }
      })
    }
    setDirtyOrgs(prev => new Set([...prev, 'org-root']))
  }

  // 集团批量分配
  const applyBatchAssign = () => {
    if (selectedRows.size === 0 || batchDepts.size === 0) return
    setAssignment(prev => {
      const next = { ...prev }
      selectedRows.forEach(childId => {
        const cur = new Set(prev[childId] ?? [])
        batchDepts.forEach(deptId => cur.add(deptId))
        next[childId] = cur
      })
      return next
    })
    setPermMap(pm => {
      const updates: PermMap = {}
      selectedRows.forEach(childId => {
        batchDepts.forEach(deptId => {
          const key = `${deptId}::${childId}`
          if (!(key in pm)) updates[key] = 'editable'
        })
      })
      return Object.keys(updates).length > 0 ? { ...pm, ...updates } : pm
    })
    setDirtyOrgs(prev => new Set([...prev, 'org-root']))
    setSelectedRows(new Set())
    setBatchDepts(new Set())
  }

  // 验证并提交添加物料
  const submitAddMaterial = () => {
    const errors: Partial<AddMaterialForm> = {}
    if (!addForm.projectCode.trim()) errors.projectCode = '请选择或输入项目编号'
    if (!addForm.projectName.trim() && !existingProject) errors.projectName = '新项目必须填写项目名称'
    if (!addForm.materialCode.trim()) errors.materialCode = '请输入物料编码'
    if (!addForm.materialName.trim()) errors.materialName = '请输入物料名称'
    if (!addForm.quantity || isNaN(Number(addForm.quantity)) || Number(addForm.quantity) <= 0)
      errors.quantity = '请输入有效用量'
    setFormErrors(errors)
    if (Object.keys(errors).length > 0) return

    const newChild: BomChild = {
      id: `child-${Date.now()}`,
      materialCode: addForm.materialCode.trim(),
      materialName: addForm.materialName.trim(),
      specModel: addForm.specModel.trim(),
      quantity: Number(addForm.quantity),
      unit: addForm.unit.trim() || 'PCS',
    }

    setProjects(prev => {
      const idx = prev.findIndex(p => p.projectCode === addForm.projectCode.trim())
      if (idx >= 0) {
        // 项目已存在 → 合并到第一个 EBOM 下（或新建一个占位 EBOM）
        const updated = prev.map((p, i) => {
          if (i !== idx) return p
          const eboms = [...p.eboms]
          if (eboms.length > 0) {
            // 追加到项目第一个 EBOM 的子项列表
            eboms[0] = { ...eboms[0], children: [...eboms[0].children, newChild] }
          } else {
            eboms.push({
              id: `ebom-${Date.now()}`,
              materialCode: addForm.materialCode,
              materialName: addForm.materialName,
              bomStatus: 'created',
              processVersion: 'V1.0',
              revisionVersion: '',
              createDate: new Date().toISOString().slice(0, 10),
              children: [newChild],
            })
          }
          return { ...p, eboms }
        })
        return updated
      } else {
        // 项目不存在 → 新建项目卡片
        const projectId = `p-${Date.now()}`
        const ebomId = `ebom-${Date.now()}`
        const newProject: ProjectNode = {
          id: projectId,
          projectCode: addForm.projectCode.trim(),
          projectName: addForm.projectName.trim(),
          department: '-',
          manager: '-',
          status: '进行中',
          eboms: [{
            id: ebomId,
            materialCode: addForm.materialCode,
            materialName: addForm.materialName,
            bomStatus: 'created',
            processVersion: 'V1.0',
            revisionVersion: '',
            createDate: new Date().toISOString().slice(0, 10),
            children: [newChild],
          }],
        }
        // 展开新建的项目和 EBOM
        setExpandedProjects(s => new Set([...s, projectId]))
        setExpandedEBOMs(s => new Set([...s, ebomId]))
        // 初始化 assignment
        setAssignment(a => ({ ...a, [newChild.id]: new Set() }))
        return [...prev, newProject]
      }
    })

    setShowAddModal(false)
    setAddForm(FORM_INIT)
    setFormErrors({})
  }

  const handleSave = () => {
    if (!selectedOrg) return
    setSavedOrgs(prev => new Set([...prev, selectedOrg.id]))
    setDirtyOrgs(prev => { const n = new Set(prev); n.delete(selectedOrg.id); return n })
  }

  const handleReset = () => {
    if (!selectedOrg) return
    setPermMap(prev => {
      const next = { ...prev }
      ALL_CHILD_IDS.forEach(id => { delete next[`${selectedOrg.id}::${id}`] })
      return next
    })
    setDirtyOrgs(prev => { const n = new Set(prev); n.delete(selectedOrg.id); return n })
  }

  const toggleProject = (id: string) =>
    setExpandedProjects(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const toggleEBOM = (id: string) =>
    setExpandedEBOMs(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })

  // 全选当前可见子项（集团视角用）
  const allVisibleChildIds = useMemo(() =>
    PROJECT_DATA.flatMap(p => p.eboms.flatMap(e => e.children.map(c => c.id)))
      .filter(id => !projectSearch ||
        PROJECT_DATA.some(p =>
          (p.projectName.includes(projectSearch) || p.projectCode.includes(projectSearch)) &&
          p.eboms.some(e => e.children.some(c => c.id === id))
        )
      ),
    [projectSearch]
  )
  const allChecked = allVisibleChildIds.length > 0 && allVisibleChildIds.every(id => selectedRows.has(id))

  return (
    <div className="flex h-full bg-[#f5f7fa]">

      {/* ── 左侧：组织树 ─────────────────────────────────────── */}
      <div className="w-64 shrink-0 bg-white border-r border-[#e5e9ef] flex flex-col">
        <div className="px-4 py-3 border-b border-[#f0f0f0]">
          <div className="flex items-center gap-2 mb-2.5">
            <Shield className="h-4 w-4 text-[#4a90d9]" />
            <span className="text-[13px] font-semibold text-[#262626]">组织架构</span>
          </div>
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#bbb]" />
            <Input
              value={orgSearch}
              onChange={e => setOrgSearch(e.target.value)}
              placeholder="搜索部门"
              className="h-7 text-xs pl-7 border-[#dce0e8]"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto py-1">
          {ORG_TREE.map(node => (
            <OrgTreeNode
              key={node.id} node={node} depth={0} orgSearch={orgSearch}
              selectedId={selectedOrg?.id} expandedOrgs={expandedOrgs}
              savedOrgs={savedOrgs} dirtyOrgs={dirtyOrgs}
              onToggle={id => setExpandedOrgs(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })}
              onSelect={handleSelectOrg}
            />
          ))}
        </div>
      </div>

      {/* ── 右侧：权限配置 ───────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {!selectedOrg ? (
          <div className="flex-1 flex flex-col items-center justify-center text-[#bbb] gap-3">
            <div className="w-16 h-16 rounded-full bg-[#f0f0f0] flex items-center justify-center">
              <Shield className="h-8 w-8 text-[#d0d0d0]" />
            </div>
            <p className="text-sm font-medium text-[#999]">请在左侧选择一个组织</p>
            <p className="text-xs text-[#bbb]">选择集团或事业部后，可配置 BOM 访问权限</p>
          </div>
        ) : (
          <>
            {/* 顶部操作栏 */}
            <div className="px-5 py-3 bg-white border-b border-[#e5e9ef] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                {isRoot
                  ? <Lock className="h-4 w-4 text-[#fa8c16]" />
                  : <Building2 className="h-4 w-4 text-[#4a90d9]" />
                }
                <span className="text-sm font-semibold text-[#262626]">{selectedOrg.name}</span>
                <span className="text-xs text-[#999] bg-[#f5f5f5] px-2 py-0.5 rounded">
                  {selectedOrg.memberCount} 人
                </span>
                {isRoot && (
                  <span className="text-[11px] text-[#fa8c16] bg-[#fff7e6] border border-[#ffd591] px-2 py-0.5 rounded">
                    集团最高权限 · 分配视图
                  </span>
                )}
                {dirtyOrgs.has(selectedOrg.id) && (
                  <span className="text-[10px] text-[#fa8c16] bg-[#fff7e6] border border-[#ffd591] px-1.5 py-0.5 rounded">未保存</span>
                )}
                {savedOrgs.has(selectedOrg.id) && !dirtyOrgs.has(selectedOrg.id) && (
                  <span className="flex items-center gap-0.5 text-[10px] text-[#52c41a]">
                    <CheckCircle2 className="h-3 w-3" /> 已保存
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isRoot && (
                  <Button size="sm"
                    className="h-8 px-3 text-xs bg-white border border-[#4a90d9] text-[#4a90d9] hover:bg-[#f0f7ff]"
                    onClick={() => { setAddForm(FORM_INIT); setFormErrors({}); setShowAddModal(true) }}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> 添加物料
                  </Button>
                )}
                {!isRoot && (
                  <button onClick={handleReset}
                    className="flex items-center gap-1 text-xs text-[#999] hover:text-[#555] px-2 py-1.5 rounded hover:bg-[#f5f5f5]">
                    <RotateCcw className="h-3.5 w-3.5" /> 重置
                  </button>
                )}
                <Button size="sm"
                  className="h-8 px-4 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
                  onClick={handleSave}
                  disabled={!dirtyOrgs.has(selectedOrg.id)}>
                  <Save className="h-3.5 w-3.5 mr-1.5" /> 保存
                </Button>
              </div>
            </div>

            {/* 提示栏（集团视角） */}
            {isRoot && (
              <div className="px-5 py-2 bg-[#fff7e6] border-b border-[#ffd591] flex items-center gap-2 shrink-0">
                <Info className="h-3.5 w-3.5 text-[#fa8c16] shrink-0" />
                <span className="text-[11px] text-[#ad6800]">
                  集团视角可见全部项目及批次子项。勾选子项行后，在顶部批量操作栏中选择事业部完成分配；各事业部仅可见已分配给自己的子项。
                </span>
              </div>
            )}

            {/* 搜索 + 批量操作栏 */}
            <div className="px-5 py-2.5 bg-white border-b border-[#f0f0f0] flex items-center gap-3 shrink-0 flex-wrap">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-[#bbb]" />
                <Input
                  value={projectSearch}
                  onChange={e => setProjectSearch(e.target.value)}
                  placeholder="搜索项目编号/名称"
                  className="h-7 text-xs pl-6 w-48 border-[#dce0e8]"
                />
              </div>
              {isRoot
                ? <span className="text-xs text-[#999]">共 {PROJECT_DATA.length} 个项目，勾选子项后可批量分配事业部</span>
                : <span className="text-xs text-[#999]">
                    显示已分配给【{selectedOrg.name}】的子项，共 {visibleProjects.reduce((s, p) => s + p.eboms.reduce((ss, e) => ss + e.children.length, 0), 0)} 条
                  </span>
              }
            </div>

            {/* 批量操作栏（有勾选时） */}
            {isRoot && selectedRows.size > 0 && (
              <div className="px-5 py-2.5 bg-[#e6f4ff] border-b border-[#91caff] flex items-center gap-3 shrink-0 flex-wrap">
                <CheckSquare className="h-3.5 w-3.5 text-[#1677ff] shrink-0" />
                <span className="text-xs font-medium text-[#1677ff] shrink-0">已选 {selectedRows.size} 条子项</span>
                <div className="w-px h-4 bg-[#91caff]" />
                <span className="text-xs text-[#555] shrink-0">分配给：</span>
                <div className="flex items-center gap-1.5 flex-wrap flex-1">
                  {DEPTS.map(dept => {
                    const checked = batchDepts.has(dept.id)
                    return (
                      <button key={dept.id}
                        onClick={() => setBatchDepts(prev => {
                          const next = new Set(prev)
                          checked ? next.delete(dept.id) : next.add(dept.id)
                          return next
                        })}
                        className={cn(
                          "flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border transition-all select-none",
                          checked
                            ? "bg-[#1677ff] border-[#1677ff] text-white"
                            : "bg-white border-[#c0d8f5] text-[#555] hover:border-[#4a90d9]"
                        )}>
                        {checked ? <CheckCircle2 className="h-2.5 w-2.5" /> : <Plus className="h-2.5 w-2.5" />}
                        {dept.name}
                      </button>
                    )
                  })}
                </div>
                <Button size="sm" disabled={batchDepts.size === 0} onClick={applyBatchAssign}
                  className="h-7 px-3 text-xs bg-[#1677ff] hover:bg-[#0958d9] text-white shrink-0 disabled:opacity-40">
                  确认分配
                </Button>
                <button onClick={() => { setSelectedRows(new Set()); setBatchDepts(new Set()) }}
                  className="text-[#4a90d9] hover:text-[#0958d9] text-xs flex items-center gap-0.5 shrink-0">
                  <X className="h-3 w-3" />取消
                </button>
              </div>
            )}

            {/* 内容区：项目卡片列表 */}
            <div className="flex-1 overflow-auto p-4 flex flex-col gap-3">
              {visibleProjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 gap-3 text-[#bbb]">
                  <div className="w-12 h-12 rounded-full bg-[#f5f5f5] flex items-center justify-center">
                    <Lock className="h-6 w-6 text-[#d9d9d9]" />
                  </div>
                  <p className="text-sm text-[#999]">
                    {isRoot ? '暂无项目数据' : '集团尚未为该部门分配任何物料'}
                  </p>
                  {!isRoot && <p className="text-xs">请联系集团管理员在集团视角中进行分配</p>}
                </div>
              ) : visibleProjects.map(project => {
                const isExpanded = expandedProjects.has(project.id)
                const statusMeta = projectStatusMap[project.status]
                const totalChildren = project.eboms.reduce((s, e) => s + e.children.length, 0)
                // 全选判断：该项目下所有子项是否都勾选
                const projectChildIds = project.eboms.flatMap(e => e.children.map(c => c.id))
                const allProjectSelected = projectChildIds.length > 0 && projectChildIds.every(id => selectedRows.has(id))

                return (
                  <div key={project.id} className="bg-white rounded-lg border border-[#e5e9ef] overflow-hidden shadow-sm">
                    {/* 项目卡片头 */}
                    <div className="px-5 py-3 flex items-center justify-between border-b border-[#f5f5f5]">
                      <div className="flex items-center gap-3">
                        {/* 集团视角：全选该项目子项 */}
                        {isRoot && (
                          <button
                            onClick={() => {
                              setSelectedRows(prev => {
                                const next = new Set(prev)
                                allProjectSelected
                                  ? projectChildIds.forEach(id => next.delete(id))
                                  : projectChildIds.forEach(id => next.add(id))
                                return next
                              })
                            }}
                            className="text-[#bbb] hover:text-[#1677ff] transition-colors shrink-0"
                          >
                            {allProjectSelected
                              ? <CheckSquare className="h-3.5 w-3.5 text-[#1677ff]" />
                              : <Square className="h-3.5 w-3.5" />
                            }
                          </button>
                        )}
                        <button onClick={() => toggleProject(project.id)} className="text-[#aaa] hover:text-[#4a90d9] shrink-0">
                          {isExpanded
                            ? <FolderOpen className="h-4 w-4 text-[#fa8c16]" />
                            : <Folder className="h-4 w-4 text-[#fa8c16]" />
                          }
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[#999] font-mono">{project.projectCode}</span>
                            {statusMeta && (
                              <span className="text-[10px] px-1.5 py-0 rounded border font-medium"
                                style={{ color: statusMeta.color, background: statusMeta.bg, borderColor: statusMeta.color + '44' }}>
                                {statusMeta.label}
                              </span>
                            )}
                          </div>
                          <button
                            onClick={() => toggleProject(project.id)}
                            className="text-[13px] font-semibold text-[#262626] hover:text-[#4a90d9] text-left mt-0.5"
                          >
                            {project.projectName}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-[11px] text-[#999]">
                        <span>负责人：{project.manager}</span>
                        <span>所属：{project.department}</span>
                        <button
                          onClick={() => toggleProject(project.id)}
                          className="flex items-center gap-1 text-[#4a90d9] hover:text-[#0958d9] font-medium"
                        >
                          {totalChildren} 项物料
                          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-180")} />
                        </button>
                      </div>
                    </div>

                    {/* 展开：EBOM 列表 */}
                    {isExpanded && (
                      <div className="divide-y divide-[#f5f5f5]">
                        {project.eboms.map(ebom => {
                          const isEBOMExpanded = expandedEBOMs.has(ebom.id)
                          const ebomStatus = bomStatusMap[ebom.bomStatus as keyof typeof bomStatusMap]
                          const ebomChildIds = ebom.children.map(c => c.id)
                          const allEbomSelected = ebomChildIds.length > 0 && ebomChildIds.every(id => selectedRows.has(id))

                          return (
                            <div key={ebom.id}>
                              {/* EBOM 行（成品物料） */}
                              <div className="px-5 py-2.5 bg-[#fafbfc] flex items-center justify-between hover:bg-[#f5f7fa]">
                                <div className="flex items-center gap-3">
                                  {isRoot && (
                                    <button
                                      onClick={() => {
                                        setSelectedRows(prev => {
                                          const next = new Set(prev)
                                          allEbomSelected
                                            ? ebomChildIds.forEach(id => next.delete(id))
                                            : ebomChildIds.forEach(id => next.add(id))
                                          return next
                                        })
                                      }}
                                      className="text-[#bbb] hover:text-[#1677ff] transition-colors shrink-0"
                                    >
                                      {allEbomSelected
                                        ? <CheckSquare className="h-3.5 w-3.5 text-[#1677ff]" />
                                        : <Square className="h-3.5 w-3.5" />
                                      }
                                    </button>
                                  )}
                                  <button onClick={() => toggleEBOM(ebom.id)} className="text-[#aaa] hover:text-[#4a90d9]">
                                    <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isEBOMExpanded && "rotate-90")} />
                                  </button>
                                  <Package className="h-3.5 w-3.5 text-[#4a90d9] shrink-0" />
                                  <span className="text-[#1677ff] font-mono text-[11px]">{ebom.materialCode}</span>
                                  <span className="text-[12px] font-medium text-[#333]">{ebom.materialName}</span>
                                  {ebomStatus && (
                                    <span className="text-[10px] px-1.5 py-0 rounded font-medium"
                                      style={{ color: ebomStatus.color, background: ebomStatus.bgColor }}>
                                      {ebomStatus.label}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-3 text-[11px] text-[#bbb]">
                                  <span>过程版：{ebom.processVersion}</span>
                                  {ebom.revisionVersion && <span>修订版：{ebom.revisionVersion}</span>}
                                  <span>{ebom.children.length} 项子项</span>
                                </div>
                              </div>

                              {/* 批次子项表格 */}
                              {isEBOMExpanded && (
                                <table className="w-full text-xs border-collapse">
                                  <thead>
                                    <tr className="bg-[#f0f2f5] border-b border-[#e8e8e8]">
                                      {isRoot && (
                                        <th className="w-10 px-3 py-2 text-center border-r border-[#ebebeb]">
                                          <button
                                            onClick={() => {
                                              setSelectedRows(prev => {
                                                const next = new Set(prev)
                                                allEbomSelected
                                                  ? ebomChildIds.forEach(id => next.delete(id))
                                                  : ebomChildIds.forEach(id => next.add(id))
                                                return next
                                              })
                                            }}
                                            className="text-[#999] hover:text-[#1677ff]"
                                          >
                                            {allEbomSelected
                                              ? <CheckSquare className="h-3 w-3 text-[#1677ff]" />
                                              : <Square className="h-3 w-3" />
                                            }
                                          </button>
                                        </th>
                                      )}
                                      <th className="px-4 py-2 text-left font-medium text-[#666] w-8 border-r border-[#ebebeb]">#</th>
                                      <th className="px-4 py-2 text-left font-medium text-[#666] w-36 border-r border-[#ebebeb]">物料编码</th>
                                      <th className="px-4 py-2 text-left font-medium text-[#666] border-r border-[#ebebeb]">物料名称</th>
                                      <th className="px-4 py-2 text-left font-medium text-[#666] w-24 border-r border-[#ebebeb]">规格型号</th>
                                      <th className="px-4 py-2 text-center font-medium text-[#666] w-16 border-r border-[#ebebeb]">用量</th>
                                      <th className="px-4 py-2 text-center font-medium text-[#666] w-12 border-r border-[#ebebeb]">单位</th>
                                      <th className="px-4 py-2 text-center font-medium text-[#666]">
                                        {isRoot ? (
                                          <span className="flex items-center justify-center gap-1">
                                            <Building2 className="h-3 w-3 text-[#fa8c16]" />分配事业部
                                          </span>
                                        ) : (
                                          <span className="flex items-center justify-center gap-1">
                                            <Shield className="h-3 w-3 text-[#4a90d9]" />权限设置
                                          </span>
                                        )}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {ebom.children.map((child, ci) => {
                                      const isSelected = selectedRows.has(child.id)
                                      const assigned = assignment[child.id] ?? new Set()
                                      const perm = getPerm(child.id)

                                      return (
                                        <tr key={child.id} className={cn(
                                          "border-b border-[#f0f0f0] transition-colors",
                                          isSelected ? "bg-[#f0f7ff]" : ci % 2 === 1 ? "bg-[#fafafa]" : "bg-white",
                                          "hover:bg-[#f5f9ff]"
                                        )}>
                                          {isRoot && (
                                            <td className="px-3 py-2 text-center border-r border-[#f0f0f0]">
                                              <button
                                                onClick={() => setSelectedRows(prev => {
                                                  const next = new Set(prev)
                                                  next.has(child.id) ? next.delete(child.id) : next.add(child.id)
                                                  return next
                                                })}
                                                className="text-[#bbb] hover:text-[#1677ff]"
                                              >
                                                {isSelected
                                                  ? <CheckSquare className="h-3 w-3 text-[#1677ff]" />
                                                  : <Square className="h-3 w-3" />
                                                }
                                              </button>
                                            </td>
                                          )}
                                          <td className="px-4 py-2 text-[#bbb] text-center border-r border-[#f0f0f0]">{ci + 1}</td>
                                          <td className="px-4 py-2 border-r border-[#f0f0f0]">
                                            <span className="text-[#1677ff] font-mono text-[11px]">{child.materialCode}</span>
                                          </td>
                                          <td className="px-4 py-2 border-r border-[#f0f0f0] text-[#333]">{child.materialName}</td>
                                          <td className="px-4 py-2 border-r border-[#f0f0f0] text-[#666]">{child.specModel || '-'}</td>
                                          <td className="px-4 py-2 text-center border-r border-[#f0f0f0] text-[#555]">{child.quantity}</td>
                                          <td className="px-4 py-2 text-center border-r border-[#f0f0f0] text-[#666]">{child.unit}</td>
                                          <td className="px-4 py-2">
                                            {isRoot ? (
                                              /* 集团视角：分配事业部 */
                                              <div className="flex items-center gap-1.5 flex-wrap">
                                                {DEPTS.map(dept => {
                                                  const isAssigned = assigned.has(dept.id)
                                                  return (
                                                    <button key={dept.id}
                                                      onClick={() => toggleAssign(child.id, dept.id)}
                                                      className={cn(
                                                        "flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border transition-all",
                                                        isAssigned
                                                          ? "bg-[#e6f4ff] border-[#91caff] text-[#1677ff]"
                                                          : "bg-white border-[#e5e5e5] text-[#bbb] hover:border-[#4a90d9] hover:text-[#4a90d9]"
                                                      )}>
                                                      {isAssigned
                                                        ? <CheckCircle2 className="h-2.5 w-2.5" />
                                                        : <Plus className="h-2.5 w-2.5" />
                                                      }
                                                      {dept.name}
                                                    </button>
                                                  )
                                                })}
                                              </div>
                                            ) : (
                                              /* 事业部视角：权限设置 */
                                              <PermSelector value={perm} onChange={v => setPerm(child.id, v)} />
                                            )}
                                          </td>
                                        </tr>
                                      )
                                    })}
                                  </tbody>
                                </table>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* 底部说明 */}
            <div className="px-5 py-2 border-t border-[#e5e9ef] bg-white flex items-center gap-2 shrink-0">
              <Info className="h-3.5 w-3.5 text-[#bbb] shrink-0" />
              <span className="text-[11px] text-[#bbb]">
                {isRoot
                  ? '集团视角：以项目为维度，展示所有批次子项；勾选子项后在批量操作栏选择事业部完成分配，分配后各事业部可在自己视角内配置权限。'
                  : `当前显示已分配给【${selectedOrg.name}】的批次子项（共 ${visibleProjects.reduce((s, p) => s + p.eboms.reduce((ss, e) => ss + e.children.length, 0), 0)} 条）；可为每条子项单独设置权限。`
                }
              </span>
            </div>
          </>
        )}
      </div>

      {/* ── 添加物料弹窗 ──────────────────────────────────────── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30" onClick={() => setShowAddModal(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-[520px] max-w-[95vw] flex flex-col">
            {/* 弹窗头 */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#f0f0f0]">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-[#4a90d9]" />
                <span className="text-sm font-semibold text-[#262626]">添加物料</span>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-[#bbb] hover:text-[#555]">
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 表单内容 */}
            <div className="px-6 py-5 flex flex-col gap-4">
              {/* 项目选择区（必填） */}
              <div className="rounded-lg border border-[#e5e9ef] p-4 bg-[#fafbfc]">
                <div className="flex items-center gap-1.5 mb-3">
                  <FolderOpen className="h-3.5 w-3.5 text-[#fa8c16]" />
                  <span className="text-xs font-semibold text-[#333]">所属项目</span>
                  <span className="text-[10px] text-[#ff4d4f] ml-0.5">*必填</span>
                </div>
                {/* 项目编号（带下拉选已有项目） */}
                <div className="mb-3">
                  <label className="text-[11px] text-[#888] mb-1 block">项目编号</label>
                  <div className="relative">
                    <Input
                      value={addForm.projectCode}
                      onChange={e => setAddForm(f => ({ ...f, projectCode: e.target.value }))}
                      placeholder="输入或选择已有项目编号"
                      className={cn("h-8 text-xs border-[#dce0e8]", formErrors.projectCode && "border-[#ff4d4f]")}
                      list="project-code-list"
                    />
                    <datalist id="project-code-list">
                      {projects.map(p => (
                        <option key={p.id} value={p.projectCode}>{p.projectCode} - {p.projectName}</option>
                      ))}
                    </datalist>
                  </div>
                  {formErrors.projectCode && (
                    <p className="text-[10px] text-[#ff4d4f] mt-0.5 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />{formErrors.projectCode}
                    </p>
                  )}
                </div>
                {/* 已有项目提示 / 新项目名称输入 */}
                {existingProject ? (
                  <div className="flex items-center gap-2 px-3 py-2 bg-[#e6f4ff] border border-[#91caff] rounded text-xs text-[#1677ff]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>物料将合并到已有项目：<strong>{existingProject.projectName}</strong>（{existingProject.eboms.reduce((s, e) => s + e.children.length, 0)} 条现有子项）</span>
                  </div>
                ) : addForm.projectCode.trim() ? (
                  <div>
                    <label className="text-[11px] text-[#888] mb-1 block">项目名称 <span className="text-[#ff4d4f]">*</span></label>
                    <Input
                      value={addForm.projectName}
                      onChange={e => setAddForm(f => ({ ...f, projectName: e.target.value }))}
                      placeholder="新项目名称"
                      className={cn("h-8 text-xs border-[#dce0e8]", formErrors.projectName && "border-[#ff4d4f]")}
                    />
                    {formErrors.projectName && (
                      <p className="text-[10px] text-[#ff4d4f] mt-0.5 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />{formErrors.projectName}
                      </p>
                    )}
                    <p className="text-[10px] text-[#fa8c16] mt-1 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />该项目编号不存在，将新建项目卡片
                    </p>
                  </div>
                ) : null}
              </div>

              {/* 物料信息 */}
              <div>
                <div className="flex items-center gap-1.5 mb-3">
                  <Package className="h-3.5 w-3.5 text-[#4a90d9]" />
                  <span className="text-xs font-semibold text-[#333]">物料信息</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-[#888] mb-1 block">物料编码 <span className="text-[#ff4d4f]">*</span></label>
                    <Input
                      value={addForm.materialCode}
                      onChange={e => setAddForm(f => ({ ...f, materialCode: e.target.value }))}
                      placeholder="如：1401021122"
                      className={cn("h-8 text-xs border-[#dce0e8]", formErrors.materialCode && "border-[#ff4d4f]")}
                    />
                    {formErrors.materialCode && (
                      <p className="text-[10px] text-[#ff4d4f] mt-0.5">{formErrors.materialCode}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] text-[#888] mb-1 block">物料名称 <span className="text-[#ff4d4f]">*</span></label>
                    <Input
                      value={addForm.materialName}
                      onChange={e => setAddForm(f => ({ ...f, materialName: e.target.value }))}
                      placeholder="如：驱动电机"
                      className={cn("h-8 text-xs border-[#dce0e8]", formErrors.materialName && "border-[#ff4d4f]")}
                    />
                    {formErrors.materialName && (
                      <p className="text-[10px] text-[#ff4d4f] mt-0.5">{formErrors.materialName}</p>
                    )}
                  </div>
                  <div>
                    <label className="text-[11px] text-[#888] mb-1 block">规格型号</label>
                    <Input
                      value={addForm.specModel}
                      onChange={e => setAddForm(f => ({ ...f, specModel: e.target.value }))}
                      placeholder="如：DM-42"
                      className="h-8 text-xs border-[#dce0e8]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-[11px] text-[#888] mb-1 block">用量 <span className="text-[#ff4d4f]">*</span></label>
                      <Input
                        value={addForm.quantity}
                        onChange={e => setAddForm(f => ({ ...f, quantity: e.target.value }))}
                        placeholder="1"
                        type="number" min="0.01" step="1"
                        className={cn("h-8 text-xs border-[#dce0e8]", formErrors.quantity && "border-[#ff4d4f]")}
                      />
                    </div>
                    <div className="w-20">
                      <label className="text-[11px] text-[#888] mb-1 block">单位</label>
                      <Input
                        value={addForm.unit}
                        onChange={e => setAddForm(f => ({ ...f, unit: e.target.value }))}
                        placeholder="PCS"
                        className="h-8 text-xs border-[#dce0e8]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-[#f0f0f0]">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-1.5 text-xs text-[#555] border border-[#dce0e8] rounded hover:bg-[#f5f5f5]"
              >
                取消
              </button>
              <Button
                size="sm"
                onClick={submitAddMaterial}
                className="h-8 px-5 text-xs bg-[#4a90d9] hover:bg-[#3a7bc8] text-white"
              >
                {existingProject ? '添加并合并到项目' : '新建项目并添加'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── 组织树节点 ───────────────────────────────────────────────
function OrgTreeNode({
  node, depth, orgSearch, selectedId, expandedOrgs, savedOrgs, dirtyOrgs, onToggle, onSelect,
}: {
  node: OrgNode; depth: number; orgSearch: string; selectedId?: string
  expandedOrgs: Set<string>; savedOrgs: Set<string>; dirtyOrgs: Set<string>
  onToggle: (id: string) => void; onSelect: (node: OrgNode) => void
}) {
  const hasChildren = (node.children ?? []).length > 0
  const isExpanded = expandedOrgs.has(node.id)
  const isSelected = selectedId === node.id
  const isVisible = !orgSearch || node.name.includes(orgSearch)
  const childrenVisible = hasChildren && (node.children ?? []).some(c => !orgSearch || c.name.includes(orgSearch))
  if (!isVisible && !childrenVisible) return null

  const OrgIcon = node.type === 'company' ? Lock : Users

  return (
    <div>
      <button
        onClick={() => { if (hasChildren) onToggle(node.id); onSelect(node) }}
        className={cn(
          "w-full flex items-center gap-2 py-2 pr-3 text-[12.5px] transition-colors border-l-2 border-transparent hover:bg-[#f0f5fa]",
          isSelected
            ? node.id === 'org-root'
              ? "bg-[#fff7e6] border-l-[#fa8c16] text-[#ad6800]"
              : "bg-[#e8f1fb] border-l-[#4a90d9] text-[#4a90d9]"
            : "text-[#333]"
        )}
        style={{ paddingLeft: `${12 + depth * 16}px` }}
      >
        {hasChildren
          ? <ChevronRight className={cn("h-3.5 w-3.5 text-[#aaa] shrink-0 transition-transform", isExpanded && "rotate-90")} />
          : <span className="w-3.5 shrink-0" />
        }
        <OrgIcon className={cn(
          "h-3.5 w-3.5 shrink-0",
          isSelected
            ? node.id === 'org-root' ? "text-[#fa8c16]" : "text-[#4a90d9]"
            : node.id === 'org-root' ? "text-[#fa8c16]" : "text-[#8c8c8c]"
        )} />
        <span className="flex-1 text-left truncate">{node.name}</span>
        <div className="flex items-center gap-1 shrink-0">
          {dirtyOrgs.has(node.id) && <span className="w-1.5 h-1.5 rounded-full bg-[#fa8c16]" />}
          {savedOrgs.has(node.id) && !dirtyOrgs.has(node.id) && <CheckCircle2 className="h-3 w-3 text-[#52c41a]" />}
          <span className="text-[10px] text-[#bbb]">{node.memberCount}</span>
        </div>
      </button>
      {hasChildren && isExpanded && (
        <div>
          {(node.children ?? []).map(child => (
            <OrgTreeNode
              key={child.id} node={child} depth={depth + 1} orgSearch={orgSearch}
              selectedId={selectedId} expandedOrgs={expandedOrgs} savedOrgs={savedOrgs}
              dirtyOrgs={dirtyOrgs} onToggle={onToggle} onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── 权限选择器 ───────────────────────────────────────────────
function PermSelector({ value, onChange }: { value: PermLevel; onChange: (v: PermLevel) => void }) {
  return (
    <div className="flex items-center gap-1">
      {(['editable', 'viewable', 'hidden'] as PermLevel[]).map(p => {
        const cfg = PERM_CONFIG[p]
        const isActive = value === p
        return (
          <button key={p} onClick={() => onChange(p)} title={cfg.label}
            className={cn(
              "flex items-center gap-1 rounded border transition-all text-[11px] font-medium px-2 py-0.5",
              isActive ? "border-current shadow-sm" : "border-[#e5e5e5] text-[#bbb] hover:border-current"
            )}
            style={isActive ? { color: cfg.color, background: cfg.bg, borderColor: cfg.border } : {}}>
            <span>{cfg.icon}</span>
            {cfg.label}
          </button>
        )
      })}
    </div>
  )
}
