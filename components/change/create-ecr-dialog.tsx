"use client"

import React, { useState } from "react"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Upload, X, Plus, Package, Search, Check, ChevronRight } from "lucide-react"
import { type ChangePriority } from "@/lib/change-types"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PersonSelectDialog, type Person } from "./person-select-dialog"
import { ProjectSelectDialog, type ProjectItem } from "./project-select-dialog"
import { MaterialSelectDialog, type MaterialItem } from "./material-select-dialog"
import { IssueSelectDialog, type IssueItem } from "./issue-select-dialog"
import { ImpactAnalysisDialog } from "./impact-analysis-dialog"

interface CreateECRDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (data: CreateECRData) => void
  initialData?: Partial<CreateECRData>
}

// 影响物料类型
interface AffectedMaterial {
  id: string
  materialCode: string
  materialName: string
  specModel: string
  category: string
  version: string
}

// 机台明细
interface MachineInfo {
  machineNo: string       // 机台编号
  machineType: string     // 机型
  position: string        // 部位
  module: string          // 模块
  changeType: string      // 变更类型
}

// 物料关联的项目信息（一个项目含多台机台）
interface MaterialProjectLink {
  projectNo: string
  baseName: string
  productCode: string     // 成品料号
  productName: string     // 成品名称
  machineCount: number    // 机台总数
  materialCode: string
  materialName: string
  machines: MachineInfo[] // 机台列表
}

// 附表行（扁平化，用于保存和展示）
export interface DetailTableRow {
  projectNo: string          // 项目号
  baseName: string           // 基地名称
  machineType: string        // 机型
  machineCount: number       // 机台数量
  position: string           // 部位
  module: string             // 模块
  materialCode: string       // 涉及到的物料编码
  changeReqType?: string     // 变更需求类型
  infoSource?: string        // 变更需求信息来源
  feedbackDept?: string      // 客户反馈人员所属部门
  feedbackPosition?: string  // 客户反馈人员职务
  feedbackPerson?: string    // 客户反馈人员
  issueImpact?: string       // 问题描述影响
  urgency?: string           // 紧急程度
  attachment?: string        // 附图
  closeDeadline?: string     // 要求关闭时间
  issueNo?: string           // 问题编号（整改单号）
  issueName?: string         // 问题名称
  // 保留内部字段（不在附表列显示）
  machineNo?: string
  materialName?: string
}

export interface CreateECRData {
  title: string
  requestor: string
  employeeId: string
  position: string
  company: string
  department: string
  businessOrg: string
  ecrType: string
  issueNature?: string
  reasonLevel1: string
  reasonLevel2: string
  reasonDescription: string
  reasonSupplementary: string
  affectedEquipment: string
  projectManager: string
  productLine: string
  changeLocation: string
  priority: ChangePriority
  attachments: { name: string; url: string }[]
  affectedMaterials: AffectedMaterial[]
  detailTableRows: DetailTableRow[]
  impactMachineRows: DetailTableRow[]
  ccPersons: { id: string; name: string; employeeId: string; department: string; position: string }[]
  approvers: { id: string; name: string; employeeId: string; department: string; position: string }[]
  // 顶层问题字段，选后自动同步至附表各行
  headerIssueNo?: string
  headerIssueName?: string
  headerProjectNo?: string
  headerBaseName?: string
}

const departments = ["研发部", "工艺部", "结构部", "设计部", "质量部", "生产部", "产品应用六部三组", "售后服务部"]
const companies = ["S_拉普拉斯新能源科技股份有限公司", "深圳分公司", "上海分公司"]
const ecrTypes = [
  "售后环节：客户需求变更、客户投诉集中、法规政策变化等。",
  "研发环节：设计优化、技术升级、成本优化等。",
  "生产环节：工艺改进、产能提升、质量改进等。",
  "采购环节：供应商变更、物料替代、成本控制等。",
]
const reasonLevel1Options = [
  "设计失误导致的性能问题",
  "客户需求变更",
  "成本优化需求",
  "质量改进需求",
  "工艺改进需求",
  "供应商变更",
  "法规政策变化",
]
const reasonLevel2Map: Record<string, string[]> = {
  "设计失误导致的性能问题": ["尺寸错误", "材料选型错误", "结构设计缺陷", "功能缺失"],
  "客户需求变更": ["功能变更", "外观变更", "性能要求变更", "接口变更"],
  "成本优化需求": ["材料成本优化", "工艺成本优化", "人工成本优化"],
  "质量改进需求": ["可靠性改进", "一致性改进", "安全性改进"],
  "工艺改进需求": ["生产效率提升", "良率提升", "设备更新"],
  "供应商变更": ["供应商退出", "供应商质量问题", "价格变动"],
  "法规政策变化": ["环保要求", "安全标准", "行业标准"],
}
const equipmentCategories = ["整机设备", "模组设备", "零部件", "辅助设备", "检测设备"]
const productLines = ["300系列", "500系列", "800系列", "1000系列", "定制产品线"]
const projectManagers = ["陈斌鹏", "李明", "王强", "张伟", "刘洋"]
const changeLocations = ["场内", "场外", "客户现场", "供应商现场"]
const positions = ["售后工程师", "研发工程师", "工艺工程师", "质量工程师", "项目经理", "产品经理"]

const materialDatabase: AffectedMaterial[] = [
  { id: '1', materialCode: '1302002375', materialName: '汇流板', specModel: 'AL-6061', category: '零部件', version: 'V2.0' },
  { id: '2', materialCode: '1302002374', materialName: '配电板', specModel: 'ZN-B', category: '电气件', version: 'V1.0' },
  { id: '3', materialCode: '1302002373', materialName: '风扇门', specModel: 'COLD-A', category: '结构件', version: 'V1.2' },
  { id: '4', materialCode: '1302002372', materialName: '下机架顶封板2', specModel: 'COLD-B', category: '结构件', version: 'V1.0' },
  { id: '5', materialCode: '1302002371', materialName: '支撑钣金', specModel: 'COLD-C', category: '结构件', version: 'V1.5' },
  { id: '6', materialCode: '1302002370', materialName: '门', specModel: 'COLD-D', category: '结构件', version: 'V1.0' },
  { id: '7', materialCode: '1302002369', materialName: '风扇门', specModel: 'COLD-E', category: '结构件', version: 'V1.1' },
  { id: '8', materialCode: '1302002365', materialName: '断路开关支架', specModel: 'COLD-F', category: '结构件', version: 'V1.0' },
  { id: '9', materialCode: '1402000821', materialName: 'SMC气源模组-300系列', specModel: 'SMC-300', category: '气路件', version: 'V3.0' },
  { id: '10', materialCode: '1402000820', materialName: '分气模块', specModel: 'AL-GAS', category: '气路件', version: 'V2.0' },
]

// 物料 → 项目/机台关联数据库（项目一对多机台）
const materialProjectLinks: Record<string, MaterialProjectLink[]> = {
  '1302002373': [
    {
      projectNo: 'RB9', baseName: '深圳基地', productCode: 'PRD-RP200-SZ', productName: 'RP200整机-深圳版', machineCount: 9,
      materialCode: '1302002373', materialName: '风扇门',
      machines: [
        { machineNo: 'RP200-001', machineType: 'RP-200', position: '泵连接管', module: '气路模块', changeType: '尺寸变更' },
        { machineNo: 'RP200-002', machineType: 'RP-200', position: '散热区上盖', module: '散热模块', changeType: '尺寸变更' },
        { machineNo: 'RP200-003', machineType: 'RP-200', position: '散热区下盖', module: '散热模块', changeType: '结构变更' },
      ],
    },
    {
      projectNo: 'RB12', baseName: '上海基地', productCode: 'PRD-RP300-SH', productName: 'RP300整机-上海版', machineCount: 5,
      materialCode: '1302002373', materialName: '风扇门',
      machines: [
        { machineNo: 'RP300-001', machineType: 'RP-300', position: '散热区', module: '散热模块', changeType: '结构变更' },
        { machineNo: 'RP300-002', machineType: 'RP-300', position: '进风口', module: '散热模块', changeType: '结构变更' },
      ],
    },
  ],
  '1302002374': [
    {
      projectNo: 'HZ-001', baseName: '杭州基地', productCode: 'PRD-BMS3000-HZ', productName: 'BMS3000储能系统', machineCount: 12,
      materialCode: '1302002374', materialName: '配电板',
      machines: [
        { machineNo: 'BMS3000-001', machineType: 'BMS-3000', position: '充电控制板', module: '电控模块', changeType: '材料变更' },
        { machineNo: 'BMS3000-002', machineType: 'BMS-3000', position: '充电控制板', module: '电控模块', changeType: '材料变更' },
        { machineNo: 'BMS3000-003', machineType: 'BMS-3000', position: '主配电区', module: '电控模块', changeType: '工艺变更' },
      ],
    },
    {
      projectNo: 'CD-003', baseName: '成都基地', productCode: 'PRD-BMS2000-CD', productName: 'BMS2000储能柜', machineCount: 6,
      materialCode: '1302002374', materialName: '配电板',
      machines: [
        { machineNo: 'BMS2000-001', machineType: 'BMS-2000', position: '配电单元', module: '电气模块', changeType: '工艺变更' },
        { machineNo: 'BMS2000-002', machineType: 'BMS-2000', position: '配电单元', module: '电气模块', changeType: '工艺变更' },
      ],
    },
  ],
  '1302002375': [
    {
      projectNo: 'SZ-007', baseName: '深圳基地', productCode: 'PRD-INV500-SZ', productName: 'INV500逆变器', machineCount: 20,
      materialCode: '1302002375', materialName: '汇流板',
      machines: [
        { machineNo: 'INV500-001', machineType: 'INV-500', position: '主汇流区', module: '汇流模块', changeType: '尺寸变更' },
        { machineNo: 'INV500-002', machineType: 'INV-500', position: '主汇流区', module: '汇流模块', changeType: '尺寸变更' },
        { machineNo: 'INV500-003', machineType: 'INV-500', position: '副汇流区', module: '汇流模块', changeType: '材料变更' },
        { machineNo: 'INV500-004', machineType: 'INV-500', position: '副汇流区', module: '汇流模块', changeType: '材料变更' },
      ],
    },
  ],
  '1302002371': [
    {
      projectNo: 'XA-002', baseName: '西安基地', productCode: 'PRD-CAB2000-XA', productName: 'Cabinet2000机柜', machineCount: 8,
      materialCode: '1302002371', materialName: '支撑钣金',
      machines: [
        { machineNo: 'CAB2000-001', machineType: 'Cabinet-2000', position: '支撑结构-左', module: '机械模块', changeType: '结构变更' },
        { machineNo: 'CAB2000-002', machineType: 'Cabinet-2000', position: '支撑结构-右', module: '机械模块', changeType: '结构变更' },
      ],
    },
  ],
  '1302002365': [
    {
      projectNo: 'BJ-005', baseName: '北京基地', productCode: 'PRD-CAB1000-BJ', productName: 'Cabinet1000配电柜', machineCount: 15,
      materialCode: '1302002365', materialName: '断路开关支架',
      machines: [
        { machineNo: 'CAB1000-001', machineType: 'Cabinet-1000', position: '断路开关区-A', module: '电气模块', changeType: '结构变更' },
        { machineNo: 'CAB1000-002', machineType: 'Cabinet-1000', position: '断路开关区-B', module: '电气模块', changeType: '结构变更' },
        { machineNo: 'CAB1000-003', machineType: 'Cabinet-1000', position: '断路开关区-C', module: '电气模块', changeType: '结构变更' },
      ],
    },
    {
      projectNo: 'SH-009', baseName: '上海基地', productCode: 'PRD-CAB1000-SH', productName: 'Cabinet1000配电柜-上海定制', machineCount: 3,
      materialCode: '1302002365', materialName: '断路开关支架',
      machines: [
        { machineNo: 'CAB1000-101', machineType: 'Cabinet-1000', position: '断路开关区', module: '电气模块', changeType: '工艺变更' },
      ],
    },
  ],
  '1402000821': [
    {
      projectNo: 'RB9', baseName: '深圳基地', productCode: 'PRD-RP200-SZ', productName: 'RP200整机-深圳版', machineCount: 9,
      materialCode: '1402000821', materialName: 'SMC气源模组-300系列',
      machines: [
        { machineNo: 'RP200-001', machineType: 'RP-200', position: '气源接口-主', module: '气路模块', changeType: '规格变更' },
        { machineNo: 'RP200-002', machineType: 'RP-200', position: '气源接口-副', module: '气路模块', changeType: '规格变更' },
      ],
    },
    {
      projectNo: 'CD-003', baseName: '成都基地', productCode: 'PRD-AIR300-CD', productName: 'AirSource300气源设备', machineCount: 4,
      materialCode: '1402000821', materialName: 'SMC气源模组-300系列',
      machines: [
        { machineNo: 'AIR300-001', machineType: 'AirSource-300', position: '气路入口', module: '气路模块', changeType: '材料变更' },
        { machineNo: 'AIR300-002', machineType: 'AirSource-300', position: '气路入口', module: '气路模块', changeType: '材料变更' },
      ],
    },
  ],
  '1402000820': [
    {
      projectNo: 'SZ-007', baseName: '深圳基地', productCode: 'PRD-RP200-SZ', productName: 'RP200整机-深圳版', machineCount: 7,
      materialCode: '1402000820', materialName: '分气模块',
      machines: [
        { machineNo: 'RP200-001', machineType: 'RP-200', position: '分气口-1', module: '气路模块', changeType: '供应商变更' },
        { machineNo: 'RP200-002', machineType: 'RP-200', position: '分气口-2', module: '气路模块', changeType: '供应商变更' },
        { machineNo: 'RP200-003', machineType: 'RP-200', position: '分气口-3', module: '气路模块', changeType: '供应商变更' },
      ],
    },
  ],
}

const emptyForm: CreateECRData = {
  title: '',
  requestor: '',
  employeeId: '',
  position: '',
  company: '',
  department: '',
  businessOrg: '',
  ecrType: '',
  issueNature: '',
  reasonLevel1: '',
  reasonLevel2: '',
  reasonDescription: '',
  reasonSupplementary: '',
  affectedEquipment: '',
  projectManager: '',
  productLine: '',
  changeLocation: '',
  priority: 'medium',
  attachments: [],
  affectedMaterials: [],
  detailTableRows: [],
  impactMachineRows: [],
  headerIssueNo: '',
  headerIssueName: '',
  headerProjectNo: '',
  headerBaseName: '',
}

export function CreateECRDialog({ open, onOpenChange, onCreate, initialData }: CreateECRDialogProps) {
  const isEditMode = !!initialData
  const [formData, setFormData] = useState<CreateECRData>(emptyForm)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showMaterialSelectDialog, setShowMaterialSelectDialog] = useState(false)
  const [showCcDialog, setShowCcDialog] = useState(false)
  const [showApproverDialog, setShowApproverDialog] = useState(false)
  const [showProjectSelectDialog, setShowProjectSelectDialog] = useState(false)
  const [showMaterialCodeDialog, setShowMaterialCodeDialog] = useState(false)
  const [showIssueSelectDialog, setShowIssueSelectDialog] = useState(false)
  const [showHeaderIssueDialog, setShowHeaderIssueDialog] = useState(false)
  const [ccPersons, setCcPersons] = useState<Person[]>([])
  const [approvers, setApprovers] = useState<Person[]>([])
  const [materialSearch, setMaterialSearch] = useState('')
  const [pendingMaterial, setPendingMaterial] = useState<AffectedMaterial | null>(null)
  const [expandedProducts, setExpandedProducts] = useState<Set<number>>(new Set()) // 展开的成品索引
  const [pendingLinks, setPendingLinks] = useState<MaterialProjectLink[]>([])
  const [selectedLinkRows, setSelectedLinkRows] = useState<Set<string>>(new Set())
  // 影响分析弹窗
  const [impactDialogOpen, setImpactDialogOpen] = useState(false)
  const [impactDialogRow, setImpactDialogRow] = useState<DetailTableRow | null>(null)
  // 附表编辑中的行 index
  const [editingRowIndex, setEditingRowIndex] = useState<number | null>(null)
  const [editingRowData, setEditingRowData] = useState<DetailTableRow>({
    projectNo: '', baseName: '', machineNo: '', machineType: '', machineCount: 0,
    position: '', module: '', changeType: '', materialCode: '', materialName: '',
  })

  // 编辑模式：打开时回填表单
  React.useEffect(() => {
    if (open && initialData) {
      setFormData({ ...emptyForm, ...initialData } as CreateECRData)
    } else if (open && !initialData) {
      setFormData(emptyForm)
    }
  }, [open, initialData])

  const reasonLevel2Options = formData.reasonLevel1 ? reasonLevel2Map[formData.reasonLevel1] || [] : []

  const filteredMaterials = materialDatabase.filter(m =>
    m.materialCode.toLowerCase().includes(materialSearch.toLowerCase()) ||
    m.materialName.toLowerCase().includes(materialSearch.toLowerCase())
  )

  const updateField = (field: keyof CreateECRData, value: string | { name: string; url: string }[]) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }))
  }

  // 选中物料后在右侧实时展示关联成品/机台（不关闭弹窗）
  const handleAddMaterial = (material: AffectedMaterial) => {
    if (formData.affectedMaterials.find(m => m.id === material.id)) return
    const links = materialProjectLinks[material.materialCode] || []
    setPendingMaterial(material)
    setPendingLinks(links)
    setExpandedProducts(new Set()) // 重置展开状态
    // 默认全选所有机台
    const allKeys = links.flatMap((link, pi) =>
      link.machines.map((_, mi) => machineKey(pi, mi))
    )
    setSelectedLinkRows(new Set(allKeys))
  }

  // 确认添加物料：将选中的机台（按 key 过滤）写入附表
  const handleConfirmLinkedInfo = () => {
    if (!pendingMaterial) return
    const flatRows: DetailTableRow[] = pendingLinks.flatMap((link, pi) =>
      link.machines
        .filter((_, mi) => selectedLinkRows.has(machineKey(pi, mi)))
        .map(machine => ({
          projectNo: link.projectNo,
          baseName: link.baseName,
          machineNo: machine.machineNo,
          machineType: machine.machineType,
          machineCount: link.machineCount,
          position: machine.position,
          module: machine.module,
          materialCode: link.materialCode,
          materialName: link.materialName,
          changeReqType: '',
          infoSource: '',
          feedbackDept: '',
          feedbackPosition: '',
          feedbackPerson: '',
          issueImpact: '',
          urgency: '',
          attachment: '',
          closeDeadline: '',
        }))
    )
    setFormData(prev => ({
      ...prev,
      affectedMaterials: [...prev.affectedMaterials, pendingMaterial],
      impactMachineRows: [...prev.impactMachineRows, ...flatRows],
    }))
    setPendingMaterial(null)
    setPendingLinks([])
    setSelectedLinkRows(new Set())
    setMaterialSearch('')
    setShowMaterialSelectDialog(false)
  }

  const handleRemoveMaterial = (materialId: string) => {
    const material = formData.affectedMaterials.find(m => m.id === materialId)
    setFormData(prev => ({
      ...prev,
      affectedMaterials: prev.affectedMaterials.filter(m => m.id !== materialId),
      impactMachineRows: material
        ? prev.impactMachineRows.filter(r => r.materialCode !== material.materialCode)
        : prev.impactMachineRows,
    }))
  }

  // key 格式："{projectIndex}-{machineIndex}"
  const machineKey = (pi: number, mi: number) => `${pi}-${mi}`

  const toggleMachine = (pi: number, mi: number) => {
    const key = machineKey(pi, mi)
    setSelectedLinkRows(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const toggleProject = (pi: number) => {
    const keys = pendingLinks[pi].machines.map((_, mi) => machineKey(pi, mi))
    const allSelected = keys.every(k => selectedLinkRows.has(k))
    setSelectedLinkRows(prev => {
      const next = new Set(prev)
      if (allSelected) keys.forEach(k => next.delete(k))
      else keys.forEach(k => next.add(k))
      return next
    })
  }

  const selectAllMachines = () => {
    const allKeys = pendingLinks.flatMap((link, pi) =>
      link.machines.map((_, mi) => machineKey(pi, mi))
    )
    setSelectedLinkRows(new Set(allKeys))
  }

  const clearAllMachines = () => setSelectedLinkRows(new Set())

  const selectedMachineCount = selectedLinkRows.size

  // 切换成品展开/折叠
  const toggleProductExpand = (pi: number) => {
    setExpandedProducts(prev => {
      const next = new Set(prev)
      if (next.has(pi)) next.delete(pi)
      else next.add(pi)
      return next
    })
  }

  // 附表：开始编辑某行
  const handleEditRow = (index: number) => {
    setEditingRowIndex(index)
    setEditingRowData({ ...formData.detailTableRows[index] })
  }

  // 附表：保存编辑行
  const handleSaveRow = (index: number) => {
    setFormData(prev => {
      const rows = [...prev.detailTableRows]
      rows[index] = { ...editingRowData }
      return { ...prev, detailTableRows: rows }
    })
    setEditingRowIndex(null)
  }

  // 附表：取消编辑
  const handleCancelEdit = () => {
    setEditingRowIndex(null)
  }

  // 附表：删除某行
  const handleDeleteRow = (index: number) => {
    setFormData(prev => ({
      ...prev,
      detailTableRows: prev.detailTableRows.filter((_, i) => i !== index),
    }))
    if (editingRowIndex === index) setEditingRowIndex(null)
  }

  // 附表：新增空行（进入编辑态）
  const handleAddRow = () => {
    const newRow: DetailTableRow = {
      projectNo: formData.headerProjectNo || '',
      baseName: formData.headerBaseName || '',
      issueNo: formData.headerIssueNo || '',
      issueName: formData.headerIssueName || '',
      machineNo: '', machineType: '', machineCount: 0,
      position: '', module: '', changeType: '', materialCode: '', materialName: '',
    }
    setFormData(prev => ({
      ...prev,
      detailTableRows: [...prev.detailTableRows, newRow],
    }))
    setEditingRowData(newRow)
    setEditingRowIndex(formData.detailTableRows.length)
  }

  // 附表内联编辑：更新字段
  const updateEditingField = (field: keyof MaterialProjectLink, value: string | number) => {
    setEditingRowData(prev => ({ ...prev, [field]: value }))
  }

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}
    if (!formData.requestor.trim()) newErrors.requestor = "请输入申请人"
    if (!formData.department) newErrors.department = "请选择所属部门"
    if (!formData.ecrType) newErrors.ecrType = "请选择ECR类型"
    if (!formData.reasonLevel1) newErrors.reasonLevel1 = "请选择一级分类"
    if (!formData.reasonDescription.trim()) newErrors.reasonDescription = "请输入原因简述"
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleCreate = () => {
    if (!validate()) return
    const today = new Date().toISOString().split('T')[0].replace(/-/g, '')
    const title = formData.title || `工程变更ECR申请单-${formData.requestor}-${today}`
    onCreate({ ...formData, title })
    resetForm()
    onOpenChange(false)
  }

  const resetForm = () => {
    setFormData(emptyForm)
    setErrors({})
    setMaterialSearch('')
    setPendingMaterial(null)
    setPendingLinks([])
    setSelectedLinkRows(new Set())
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) resetForm() }}>
        <DialogContent className="w-[95vw] h-[90vh] max-w-none sm:max-w-none p-0 gap-0 overflow-hidden flex flex-col" showCloseButton={false}>
          <DialogHeader className="px-6 py-4 border-b border-[#e8e8e8] shrink-0">
            <DialogTitle className="text-lg font-medium">{isEditMode ? '编辑工程变更ECR申请单' : '新建工程变更ECR申请单'}</DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-auto p-6">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="basic">基础信息</TabsTrigger>
                <TabsTrigger value="impact">影响分析</TabsTrigger>
              </TabsList>

              {/* 基础信息 */}
              <TabsContent value="basic" className="space-y-6">
                {/* 流程支持文件 */}
                <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                  <Label className="text-sm text-[#8c8c8c] text-right">流程支持文件:</Label>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button variant="outline" size="sm" className="text-xs">
                      <Upload className="h-3.5 w-3.5 mr-1.5" />
                      上传附件
                    </Button>
                    {formData.attachments.map((file, index) => (
                      <div key={index} className="flex items-center gap-1 px-2 py-1 bg-[#f5f5f5] rounded text-xs">
                        <span>{file.name}</span>
                        <X
                          className="h-3 w-3 cursor-pointer text-[#999] hover:text-[#333]"
                          onClick={() => updateField('attachments', formData.attachments.filter((_, i) => i !== index))}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* 基础信息区块 */}
                <div>
                  <h3 className="text-sm font-medium text-[#262626] mb-4 pb-2 border-b border-[#e8e8e8]">基础信息</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                      <Label className="text-sm text-[#8c8c8c] text-right">
                        <span className="text-[#f5222d]">*</span> 流程标题:
                      </Label>
                      <Input
                        value={formData.title}
                        onChange={(e) => updateField('title', e.target.value)}
                        placeholder="留空将自动生成��工程变更ECR申请单-申请人-日期"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">
                          <span className="text-[#f5222d]">*</span> 申请人:
                        </Label>
                        <div>
                          <Input
                            value={formData.requestor}
                            onChange={(e) => updateField('requestor', e.target.value)}
                            placeholder="请输入申请人姓名"
                            className={`h-8 text-sm ${errors.requestor ? 'border-[#f5222d]' : ''}`}
                          />
                          {errors.requestor && <span className="text-[10px] text-[#f5222d]">{errors.requestor}</span>}
                        </div>
                      </div>
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">申请人工号:</Label>
                        <Input
                          value={formData.employeeId}
                          onChange={(e) => updateField('employeeId', e.target.value)}
                          placeholder="请输入工号"
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">申请人岗位:</Label>
                        <Select value={formData.position} onValueChange={(v) => updateField('position', v)}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请选择岗位" />
                          </SelectTrigger>
                          <SelectContent>
                            {positions.map(p => <SelectItem key={p} value={p} className="text-sm">{p}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">所属公司:</Label>
                        <Select value={formData.company} onValueChange={(v) => { updateField('company', v); updateField('businessOrg', v) }}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请选择公司" />
                          </SelectTrigger>
                          <SelectContent>
                            {companies.map(c => <SelectItem key={c} value={c} className="text-sm">{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">
                          <span className="text-[#f5222d]">*</span> 所属部门:
                        </Label>
                        <div>
                          <Select value={formData.department} onValueChange={(v) => updateField('department', v)}>
                            <SelectTrigger className={`h-8 text-sm ${errors.department ? 'border-[#f5222d]' : ''}`}>
                              <SelectValue placeholder="请选择部门" />
                            </SelectTrigger>
                            <SelectContent>
                              {departments.map(d => <SelectItem key={d} value={d} className="text-sm">{d}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          {errors.department && <span className="text-[10px] text-[#f5222d]">{errors.department}</span>}
                        </div>
                      </div>
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">紧急程度:</Label>
                        <Select value={formData.priority} onValueChange={(v) => updateField('priority', v as ChangePriority)}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low" className="text-sm">低</SelectItem>
                            <SelectItem value="medium" className="text-sm">中</SelectItem>
                            <SelectItem value="high" className="text-sm">高</SelectItem>
                            <SelectItem value="urgent" className="text-sm">紧急</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 业务信息区块 */}
                <div>
                  <h3 className="text-sm font-medium text-[#262626] mb-4 pb-2 border-b border-[#e8e8e8]">业务信息</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[160px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">业务所属组织:</Label>
                        <Select value={formData.businessOrg} onValueChange={(v) => updateField('businessOrg', v)}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请选择组织" />
                          </SelectTrigger>
                          <SelectContent>
                            {companies.map(c => <SelectItem key={c} value={c} className="text-sm">{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">
                          <span className="text-[#f5222d]">*</span> 变更需求（ECR）类型:
                        </Label>
                        <div>
                          <Select value={formData.ecrType} onValueChange={(v) => updateField('ecrType', v)}>
                            <SelectTrigger className={`h-8 text-sm ${errors.ecrType ? 'border-[#f5222d]' : ''}`}>
                              <SelectValue placeholder="请选择ECR类型" />
                            </SelectTrigger>
                            <SelectContent>
                              {ecrTypes.map(t => <SelectItem key={t} value={t} className="text-sm">{t}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          {errors.ecrType && <span className="text-[10px] text-[#f5222d]">{errors.ecrType}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">
                          <span className="text-[#f5222d]">*</span> 变更需求的原因-一级分类:
                        </Label>
                        <div>
                          <Select value={formData.reasonLevel1} onValueChange={(v) => { updateField('reasonLevel1', v); updateField('reasonLevel2', '') }}>
                            <SelectTrigger className={`h-8 text-sm ${errors.reasonLevel1 ? 'border-[#f5222d]' : ''}`}>
                              <SelectValue placeholder="请选择一级分类" />
                            </SelectTrigger>
                            <SelectContent>
                              {reasonLevel1Options.map(r => <SelectItem key={r} value={r} className="text-sm">{r}</SelectItem>)}
                            </SelectContent>
                          </Select>
                          {errors.reasonLevel1 && <span className="text-[10px] text-[#f5222d]">{errors.reasonLevel1}</span>}
                        </div>
                      </div>
                      <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">变更需求的原因-二级分类:</Label>
                        <Select value={formData.reasonLevel2} onValueChange={(v) => updateField('reasonLevel2', v)} disabled={!formData.reasonLevel1}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请先选择一级分类" />
                          </SelectTrigger>
                          <SelectContent>
                            {reasonLevel2Options.map(r => <SelectItem key={r} value={r} className="text-sm">{r}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-[200px_1fr] items-start gap-4">
                      <Label className="text-sm text-[#8c8c8c] text-right pt-2">
                        <span className="text-[#f5222d]">*</span> 变更需求的原因-原因简述:
                      </Label>
                      <div>
                        <Textarea
                          value={formData.reasonDescription}
                          onChange={(e) => updateField('reasonDescription', e.target.value)}
                          placeholder="请详细描述变更原因..."
                          className={`min-h-[100px] text-sm ${errors.reasonDescription ? 'border-[#f5222d]' : ''}`}
                        />
                        {errors.reasonDescription && <span className="text-[10px] text-[#f5222d]">{errors.reasonDescription}</span>}
                      </div>
                    </div>
                    <div className="grid grid-cols-[200px_1fr] items-start gap-4">
                      <Label className="text-sm text-[#8c8c8c] text-right pt-2">变更需求的原因补充说明:</Label>
                      <Textarea
                        value={formData.reasonSupplementary}
                        onChange={(e) => updateField('reasonSupplementary', e.target.value)}
                        placeholder="补充说明（选填）"
                        className="min-h-[60px] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">变更影响设备类别:</Label>
                        <Select value={formData.affectedEquipment} onValueChange={(v) => updateField('affectedEquipment', v)}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请选择设备类别" />
                          </SelectTrigger>
                          <SelectContent>
                            {equipmentCategories.map(e => <SelectItem key={e} value={e} className="text-sm">{e}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-[200px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">变更所涉及的产品线（预估）:</Label>
                        <Select value={formData.productLine} onValueChange={(v) => updateField('productLine', v)}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请选择产品线" />
                          </SelectTrigger>
                          <SelectContent>
                            {productLines.map(p => <SelectItem key={p} value={p} className="text-sm">{p}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">变更所负责的项目���理:</Label>
                        <Select value={formData.projectManager} onValueChange={(v) => updateField('projectManager', v)}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请选择项目经理" />
                          </SelectTrigger>
                          <SelectContent>
                            {projectManagers.map(p => <SelectItem key={p} value={p} className="text-sm">{p}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                        <Label className="text-sm text-[#8c8c8c] text-right">变更发生地:</Label>
                        <Select value={formData.changeLocation} onValueChange={(v) => updateField('changeLocation', v)}>
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="请选择变更发生地" />
                          </SelectTrigger>
                          <SelectContent>
                            {changeLocations.map(l => <SelectItem key={l} value={l} className="text-sm">{l}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 问题编号 / 问题名称 */}
                <div className="grid grid-cols-2 gap-8">
                  <div className="grid grid-cols-[180px_1fr] items-center gap-4">
                    <Label className="text-sm text-[#8c8c8c] text-right">问题编号:</Label>
                    <button
                      type="button"
                      onClick={() => setShowHeaderIssueDialog(true)}
                      className="h-8 w-full border border-[#d9d9d9] rounded px-3 text-sm text-left bg-white hover:border-[#1890ff] focus:border-[#1890ff] outline-none transition-colors"
                    >
                      {formData.headerIssueNo
                        ? <span className="text-[#1677ff] font-medium">{formData.headerIssueNo}</span>
                        : <span className="text-[#bfbfbf]">请选择问题编号</span>}
                    </button>
                  </div>
                  <div className="grid grid-cols-[140px_1fr] items-center gap-4">
                    <Label className="text-sm text-[#8c8c8c] text-right">问题名称:</Label>
                    <input
                      className="h-8 w-full border border-[#d9d9d9] rounded px-3 text-sm bg-[#f5f5f5] text-[#8c8c8c] outline-none cursor-not-allowed"
                      value={formData.headerIssueName || ''}
                      readOnly
                      placeholder="自动填入"
                    />
                  </div>
                </div>

                {/* 附表 */}
                <div>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#e8e8e8]">
                    <h3 className="text-sm font-medium text-[#262626]">附表</h3>
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 text-xs bg-[#1890ff] hover:bg-[#096dd9] text-white"
                      onClick={handleAddRow}
                      disabled={editingRowIndex !== null}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      新增行
                    </Button>
                  </div>
                  <div className="border border-[#e8e8e8] rounded overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-[#fafafa]">
                        <tr>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] w-8">#</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">项目号</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">问题编号</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">问题名称</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">基地名称</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">机型</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">机台数量</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">部位</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">模块</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">涉及到的物料编码</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">变更需求类型</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">变更需求信息来源</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">客户反馈人员所属部门</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">客户反馈人员职务</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">客户反馈人员</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">问题描述影响</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">紧急程度</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">附图</th>
                          <th className="px-2 py-2 text-left font-medium text-[#666] border-b border-[#e8e8e8] whitespace-nowrap">要求关闭时间</th>
                          <th className="px-2 py-2 text-center font-medium text-[#666] border-b border-[#e8e8e8] w-16 whitespace-nowrap">操作</th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.detailTableRows.length > 0 ? (
                          formData.detailTableRows.map((row, index) =>
                            editingRowIndex === index ? (
                              // 编辑态行
                              <tr key={index} className="bg-[#e6f7ff] border-b border-[#91d5ff]">
                                <td className="px-2 py-1.5 text-[#8c8c8c]">{index + 1}</td>
                                {/* 项目号：只读，来自顶层问题选择 */}
                                <td className="px-1 py-1.5">
                                  <div className="w-full min-w-[80px] border border-[#d9d9d9] rounded px-2 py-0.5 text-xs bg-[#f5f5f5] text-[#8c8c8c] h-[26px] flex items-center">
                                    {formData.headerProjectNo
                                      ? <span className="text-[#1890ff] font-medium">{formData.headerProjectNo}</span>
                                      : <span className="text-[#bfbfbf]">-</span>}
                                  </div>
                                </td>
                                {/* 问题编号：只读，来自顶层问题选择 */}
                                <td className="px-1 py-1.5">
                                  <div className="w-full min-w-[90px] border border-[#d9d9d9] rounded px-2 py-0.5 text-xs bg-[#f5f5f5] text-[#8c8c8c] h-[26px] flex items-center">
                                    {formData.headerIssueNo
                                      ? <span className="text-[#1677ff] font-medium">{formData.headerIssueNo}</span>
                                      : <span className="text-[#bfbfbf]">-</span>}
                                  </div>
                                </td>
                                {/* 问题名称：只读，来自顶层问题选择 */}
                                <td className="px-1 py-1.5">
                                  <div className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs bg-[#f5f5f5] text-[#8c8c8c] h-[26px] flex items-center">
                                    {formData.headerIssueName
                                      ? <span>{formData.headerIssueName}</span>
                                      : <span className="text-[#bfbfbf]">自动填入</span>}
                                  </div>
                                </td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.baseName} onChange={e => updateEditingField('baseName', e.target.value)} placeholder="基地名称" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.machineType} onChange={e => updateEditingField('machineType', e.target.value)} placeholder="机型" /></td>
                                <td className="px-1 py-1.5"><input type="number" min={0} className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.machineCount} onChange={e => updateEditingField('machineCount', Number(e.target.value))} placeholder="数量" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.position} onChange={e => updateEditingField('position', e.target.value)} placeholder="部位" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.module} onChange={e => updateEditingField('module', e.target.value)} placeholder="模块" /></td>
                                <td className="px-1 py-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setShowMaterialCodeDialog(true)}
                                    className="w-full min-w-[90px] border border-[#d9d9d9] rounded px-2 py-0.5 text-xs text-left bg-white hover:border-[#1890ff] outline-none transition-colors"
                                  >
                                    {editingRowData.materialCode
                                      ? <span className="text-[#1890ff] font-medium">{editingRowData.materialCode}</span>
                                      : <span className="text-[#bfbfbf]">请选择</span>
                                    }
                                  </button>
                                </td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.changeReqType || ''} onChange={e => updateEditingField('changeReqType', e.target.value)} placeholder="变更需求类型" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.infoSource || ''} onChange={e => updateEditingField('infoSource', e.target.value)} placeholder="信息来源" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.feedbackDept || ''} onChange={e => updateEditingField('feedbackDept', e.target.value)} placeholder="所属部门" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.feedbackPosition || ''} onChange={e => updateEditingField('feedbackPosition', e.target.value)} placeholder="职务" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.feedbackPerson || ''} onChange={e => updateEditingField('feedbackPerson', e.target.value)} placeholder="反馈人员" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.issueImpact || ''} onChange={e => updateEditingField('issueImpact', e.target.value)} placeholder="问题描述影响" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.urgency || ''} onChange={e => updateEditingField('urgency', e.target.value)} placeholder="紧急程度" /></td>
                                <td className="px-1 py-1.5"><input className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.attachment || ''} onChange={e => updateEditingField('attachment', e.target.value)} placeholder="附图" /></td>
                                <td className="px-1 py-1.5"><input type="date" className="w-full border border-[#d9d9d9] rounded px-2 py-0.5 text-xs focus:border-[#1890ff] outline-none" value={editingRowData.closeDeadline || ''} onChange={e => updateEditingField('closeDeadline', e.target.value)} /></td>
                                <td className="px-2 py-1.5 text-center">
                                  <div className="flex items-center justify-center gap-1">
                                    <button type="button" onClick={() => handleSaveRow(index)} className="text-[#1890ff] hover:text-[#096dd9]" title="保存">
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                    <button type="button" onClick={handleCancelEdit} className="text-[#8c8c8c] hover:text-[#595959]" title="取消">
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ) : (
                              // 只读态行
                              <tr key={index} className="hover:bg-[#fafafa] border-b border-[#f0f0f0] last:border-b-0 group">
                                <td className="px-2 py-2 text-[#8c8c8c]">{index + 1}</td>
                                <td className="px-2 py-2 text-[#1890ff] font-medium">{row.projectNo || '-'}</td>
                                <td className="px-2 py-2 text-[#1677ff] font-medium">{row.issueNo || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.issueName || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.baseName || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.machineType || '-'}</td>
                                <td className="px-2 py-2 text-center text-[#333]">{row.machineCount || '-'}</td>
                                <td className="px-2 py-2 text-[#666]">{row.position || '-'}</td>
                                <td className="px-2 py-2 text-[#666]">{row.module || '-'}</td>
                                <td className="px-2 py-2 text-[#1890ff]">{row.materialCode || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.changeReqType || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.infoSource || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.feedbackDept || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.feedbackPosition || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.feedbackPerson || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.issueImpact || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.urgency || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.attachment || '-'}</td>
                                <td className="px-2 py-2 text-[#333]">{row.closeDeadline || '-'}</td>
                                <td className="px-2 py-2 text-center">
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => { setImpactDialogRow(row); setImpactDialogOpen(true) }}
                                      className="text-[10px] text-white bg-[#1677ff] hover:bg-[#0958d9] rounded px-1.5 py-0.5 whitespace-nowrap transition-colors"
                                      title="影响分析"
                                    >
                                      影响分析
                                    </button>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button type="button" onClick={() => handleEditRow(index)} className="text-[#1890ff] hover:text-[#096dd9]" title="编辑" disabled={editingRowIndex !== null}>
                                        <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M11.5 2.5l2 2L5 13H3v-2L11.5 2.5z" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      </button>
                                      <button type="button" onClick={() => handleDeleteRow(index)} className="text-[#f5222d] hover:text-[#cf1322]" title="删除">
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )
                          )
                        ) : (
                          <tr>
                            <td colSpan={11} className="px-3 py-6 text-center text-[#999] text-xs">
                              暂无数据，可手动新增或在"影响分析"页签中选择物料后自动生成
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </TabsContent>

              {/* 影响分析 */}
              <TabsContent value="impact" className="space-y-4">
                {/* 第一区：影响物料 */}
                <div className="border border-[#e8e8e8] rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 bg-[#fafafa] border-b border-[#e8e8e8]">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[#1890ff]" />
                      <span className="text-sm font-medium text-[#262626]">影响物料</span>
                      <span className="text-xs text-[#8c8c8c]">（选择物料后自动关联所属项目和机台信息）</span>
                    </div>
                    <Button
                      size="sm"
                      className="h-7 text-xs bg-[#1890ff] hover:bg-[#096dd9] text-white"
                      onClick={() => setShowMaterialSelectDialog(true)}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      选择物料
                    </Button>
                  </div>
                  {formData.affectedMaterials.length > 0 ? (
                    <div className="divide-y divide-[#f0f0f0]">
                      {formData.affectedMaterials.map((material) => {
                        // 从 impactMachineRows 中聚合该物料关联的成品（去重项目）
                        const relatedProjects = formData.impactMachineRows
                          .filter(r => r.materialCode === material.materialCode)
                          .reduce<{ projectNo: string; baseName: string; machineCount: number }[]>((acc, r) => {
                            if (!acc.find(p => p.projectNo === r.projectNo)) {
                              acc.push({ projectNo: r.projectNo, baseName: r.baseName, machineCount: r.machineCount })
                            }
                            return acc
                          }, [])

                        return (
                          <div key={material.id} className="px-3 py-2.5 hover:bg-[#fafafa] group">
                            <div className="flex items-center gap-3">
                              {/* 物料基本信息 */}
                              <span className="text-[#1890ff] font-medium text-xs shrink-0">{material.materialCode}</span>
                              <span className="text-[#333] text-xs shrink-0">{material.materialName}</span>
                              {material.specModel && (
                                <span className="text-[#8c8c8c] text-xs">{material.specModel}</span>
                              )}
                              <span className="px-1.5 py-0.5 bg-[#e6f7ff] text-[#1890ff] rounded text-[10px] shrink-0">{material.category}</span>
                              {material.version && (
                                <span className="text-[#8c8c8c] text-[10px] shrink-0">v{material.version}</span>
                              )}
                              <button
                                className="ml-auto text-[#f5222d] hover:text-[#cf1322] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                                onClick={() => handleRemoveMaterial(material.id)}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            {/* 所属成品（项目）展示 */}
                            {relatedProjects.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-1.5 mt-1.5 pl-0">
                                <span className="text-[10px] text-[#8c8c8c] shrink-0">所属成品：</span>
                                {relatedProjects.map(p => (
                                  <span
                                    key={p.projectNo}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#f6ffed] border border-[#b7eb8f] text-[#389e0d] rounded text-[10px]"
                                  >
                                    <span className="font-medium">{p.projectNo}</span>
                                    <span className="text-[#52c41a]">·</span>
                                    <span>{p.baseName}</span>
                                    <span className="text-[#8c8c8c] ml-0.5">{p.machineCount}台</span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <div className="mt-1 pl-0">
                                <span className="text-[10px] text-[#bfbfbf]">所属成品：暂未关联，确认机台后自动显示</span>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-[#999]">
                      <Package className="w-10 h-10 mx-auto mb-2 text-[#d9d9d9]" />
                      <p className="text-xs">暂未选择影响物料，点击"选择物料"按钮添加</p>
                    </div>
                  )}
                </div>

                {/* 第二区：变更组件所属成品（按项目分组展示机台） */}
                <div className="border border-[#e8e8e8] rounded-lg overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 bg-[#fafafa] border-b border-[#e8e8e8]">
                    <Search className="h-4 w-4 text-[#1890ff]" />
                    <span className="text-sm font-medium text-[#262626]">变更组件所属成品（项目 / 机台信息）</span>
                    <span className="text-xs text-[#8c8c8c]">（一个项目对应多台机台，根据所选物料自动关联）</span>
                  </div>
                  {formData.impactMachineRows.length > 0 ? (() => {
                    // 按项目号分组
                    const projectGroups = formData.impactMachineRows.reduce<Record<string, DetailTableRow[]>>((acc, row) => {
                      const key = `${row.projectNo}__${row.materialCode}`
                      if (!acc[key]) acc[key] = []
                      acc[key].push(row)
                      return acc
                    }, {})

                    return (
                      <div className="divide-y divide-[#f0f0f0]">
                        {Object.entries(projectGroups).map(([groupKey, rows]) => {
                          const first = rows[0]
                          return (
                            <div key={groupKey} className="hover:bg-[#fafafa] transition-colors">
                              {/* 项目头部 */}
                              <div className="flex items-center gap-3 px-4 py-2.5 bg-[#f9fafb] border-b border-[#ebebeb]">
                                <span className="text-xs font-semibold text-[#1890ff] bg-[#e6f7ff] px-2 py-0.5 rounded">
                                  {first.projectNo}
                                </span>
                                <span className="text-xs text-[#595959]">{first.baseName}</span>
                                <span className="text-xs text-[#8c8c8c]">·</span>
                                <span className="text-xs text-[#8c8c8c]">机台总数：{first.machineCount} 台</span>
                                <span className="text-xs text-[#8c8c8c]">·</span>
                                <span className="text-xs text-[#1890ff]">物料：{first.materialCode}</span>
                                <span className="ml-auto text-xs text-[#8c8c8c]">{rows.length} 条机台记录</span>
                              </div>
                              {/* 机台列表 */}
                              <table className="w-full text-xs">
                                <thead className="bg-[#f5f5f5]">
                                  <tr>
                                    <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] w-8">#</th>
                                    <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] whitespace-nowrap">��台编号</th>
                                    <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] whitespace-nowrap">机型</th>
                                    <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] whitespace-nowrap">部位</th>
                                    <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] whitespace-nowrap">模块</th>
                                    <th className="px-3 py-1.5 text-left font-medium text-[#8c8c8c] whitespace-nowrap">变更类型</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {rows.map((row, i) => (
                                    <tr key={i} className="border-t border-[#f0f0f0] hover:bg-[#fafafa]">
                                      <td className="px-3 py-1.5 text-[#bfbfbf]">{i + 1}</td>
                                      <td className="px-3 py-1.5 font-medium text-[#262626]">{row.machineNo || '-'}</td>
                                      <td className="px-3 py-1.5 text-[#595959]">{row.machineType || '-'}</td>
                                      <td className="px-3 py-1.5 text-[#666]">{row.position || '-'}</td>
                                      <td className="px-3 py-1.5 text-[#666]">{row.module || '-'}</td>
                                      <td className="px-3 py-1.5">
                                        {row.changeType
                                          ? <span className="px-1.5 py-0.5 bg-[#fff7e6] text-[#fa8c16] rounded">{row.changeType}</span>
                                          : '-'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )
                        })}
                      </div>
                    )
                  })() : (
                    <div className="text-center py-8 text-[#999]">
                      <Search className="w-10 h-10 mx-auto mb-2 text-[#d9d9d9]" />
                      <p className="text-xs">选择物料后将自动显示关联的项目和机台信息</p>
                    </div>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* 抄送人 & 指定审批人 */}
          <div className="px-6 py-0 border-t border-[#e8e8e8] shrink-0">
            {/* 抄送人 */}
            <div className="flex items-center min-h-[44px] border-b border-[#f0f0f0]">
              <span className="text-xs text-[#595959] whitespace-nowrap w-20 shrink-0">抄送人：</span>
              <div className="flex-1 flex items-center flex-wrap gap-1.5 py-2">
                {ccPersons.length === 0 && (
                  <span className="text-xs text-[#bfbfbf]">请选择 抄送人</span>
                )}
                {ccPersons.map(p => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#f0f5ff] text-[#1677ff] rounded text-xs border border-[#adc6ff]"
                  >
                    {p.name}
                    <button
                      onClick={() => setCcPersons(prev => prev.filter(x => x.id !== p.id))}
                      className="hover:text-[#0958d9]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <button
                onClick={() => setShowCcDialog(true)}
                className="ml-2 shrink-0 w-7 h-7 flex items-center justify-center rounded border border-[#d9d9d9] bg-[#fafafa] hover:bg-[#e6f4ff] hover:border-[#1677ff] text-[#595959] hover:text-[#1677ff] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {/* 指定审批人 */}
            <div className="flex items-center min-h-[44px]">
              <span className="text-xs text-[#595959] whitespace-nowrap w-20 shrink-0">指定审批人：</span>
              <div className="flex-1 flex items-center flex-wrap gap-1.5 py-2">
                {approvers.length === 0 && (
                  <span className="text-xs text-[#bfbfbf]">指定下一级审批人，如不选择则使用默认处理人，驳回时无效。多选时若下一节点为多实例并行则会进行动态加减签，若不是则只有第一个生效。</span>
                )}
                {approvers.map(p => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#fff7e6] text-[#d46b08] rounded text-xs border border-[#ffd591]"
                  >
                    {p.name}
                    <button
                      onClick={() => setApprovers(prev => prev.filter(x => x.id !== p.id))}
                      className="hover:text-[#ad4e00]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <button
                onClick={() => setShowApproverDialog(true)}
                className="ml-2 shrink-0 w-7 h-7 flex items-center justify-center rounded border border-[#d9d9d9] bg-[#fafafa] hover:bg-[#e6f4ff] hover:border-[#1677ff] text-[#595959] hover:text-[#1677ff] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t border-[#e8e8e8] shrink-0">
            <Button variant="outline" onClick={() => { resetForm(); onOpenChange(false) }}>
              取消
            </Button>
            <Button onClick={handleCreate} className="bg-[#1890ff] hover:bg-[#096dd9]">
              {isEditMode ? '保存修改' : '创建'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 物料选择弹窗：左栏搜索选择，右栏展示关联成品整机（点击展开机台） */}
      <Dialog open={showMaterialSelectDialog} onOpenChange={(open) => {
        if (!open) { setPendingMaterial(null); setPendingLinks([]); setSelectedLinkRows(new Set()); setMaterialSearch(''); setExpandedProducts(new Set()) }
        setShowMaterialSelectDialog(open)
      }}>
        <DialogContent className="w-[50vw] max-w-[50vw] sm:max-w-[50vw] h-[80vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-5 py-4 border-b shrink-0">
            <DialogTitle className="text-base">选择影响的物料</DialogTitle>
          </DialogHeader>

          <div className="flex flex-1 min-h-0">
            {/* 左栏：搜索 + 物料列表 */}
            <div className="w-[280px] shrink-0 flex flex-col border-r">
              <div className="px-3 py-2.5 border-b">
                <div className="flex items-center gap-2 px-2.5 py-1.5 border rounded-md border-[#d9d9d9] focus-within:border-[#1890ff] bg-white">
                  <Search className="w-3.5 h-3.5 text-[#8c8c8c]" />
                  <input
                    type="text"
                    placeholder="按物料编码或名称搜索..."
                    value={materialSearch}
                    onChange={(e) => setMaterialSearch(e.target.value)}
                    className="flex-1 text-xs outline-none bg-transparent"
                  />
                  {materialSearch && (
                    <button onClick={() => setMaterialSearch('')} className="text-[#8c8c8c] hover:text-[#595959]">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-auto p-2 space-y-1">
                {filteredMaterials.length > 0 ? (
                  filteredMaterials.map((material) => {
                    const isAdded = formData.affectedMaterials.some(m => m.id === material.id)
                    const isPending = pendingMaterial?.id === material.id
                    return (
                      <div
                        key={material.id}
                        className={`p-2 border rounded-md cursor-pointer transition-all select-none ${
                          isAdded
                            ? 'border-[#b7eb8f] bg-[#f6ffed] cursor-default'
                            : isPending
                            ? 'border-[#1890ff] bg-[#e6f7ff]'
                            : 'border-[#e8e8e8] hover:border-[#91d5ff] hover:bg-[#fafafa]'
                        }`}
                        onClick={() => !isAdded && handleAddMaterial(material)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1 mb-0.5">
                              <span className="text-[11px] font-medium text-[#1890ff] shrink-0">{material.materialCode}</span>
                              <span className="text-[9px] px-1 py-0.5 rounded bg-[#f0f0f0] text-[#666] shrink-0">{material.category}</span>
                            </div>
                            <div className="text-[11px] text-[#333] truncate">{material.materialName}</div>
                          </div>
                          {isAdded
                            ? <span className="text-[9px] text-[#52c41a] shrink-0">已添加</span>
                            : isPending
                            ? <ChevronRight className="w-3 h-3 text-[#1890ff] shrink-0" />
                            : null
                          }
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-8 text-[#8c8c8c]">
                    <Package className="w-8 h-8 mx-auto mb-2 text-[#d9d9d9]" />
                    <p className="text-[11px]">暂无匹配的物料</p>
                  </div>
                )}
              </div>
            </div>

            {/* 右栏：关联成品整机展示 */}
            <div className="flex-1 flex flex-col min-w-0">
              {pendingMaterial ? (
                <>
                  {/* 物料信息条 */}
                  <div className="px-4 py-2.5 border-b bg-[#f0f7ff] shrink-0">
                    <div className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 text-[#1890ff] shrink-0" />
                      <span className="text-[11px] font-medium text-[#1890ff]">{pendingMaterial.materialCode}</span>
                      <span className="text-[11px] text-[#333]">{pendingMaterial.materialName}</span>
                      {pendingLinks.length > 0 && (
                        <div className="ml-auto flex items-center gap-2">
                          <button className="text-[10px] text-[#1890ff] hover:underline" onClick={selectAllMachines}>全选机台</button>
                          <span className="text-[#d9d9d9] text-xs">|</span>
                          <button className="text-[10px] text-[#1890ff] hover:underline" onClick={clearAllMachines}>清空</button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 成品整机列表 */}
                  <div className="flex-1 overflow-auto p-3 space-y-2">
                    {pendingLinks.length > 0 ? (
                      <>
                        <p className="text-[10px] text-[#8c8c8c] mb-1">该物料关联以下成品整机，点击展开查看机台：</p>
                        {pendingLinks.map((link, pi) => {
                          const projectMachineKeys = link.machines.map((_, mi) => machineKey(pi, mi))
                          const selectedInProject = projectMachineKeys.filter(k => selectedLinkRows.has(k)).length
                          const allInProjectSelected = selectedInProject === link.machines.length
                          const someInProjectSelected = selectedInProject > 0 && !allInProjectSelected
                          const isExpanded = expandedProducts.has(pi)

                          return (
                            <div key={pi} className="border border-[#e8e8e8] rounded-lg overflow-hidden">
                              {/* 成品整机卡片头部 */}
                              <div
                                className={`flex items-center gap-2 px-3 py-2.5 cursor-pointer select-none transition-colors ${
                                  allInProjectSelected ? 'bg-[#e6f7ff]' : someInProjectSelected ? 'bg-[#f6fbff]' : 'bg-[#fafafa] hover:bg-[#f5f5f5]'
                                }`}
                                onClick={() => toggleProductExpand(pi)}
                              >
                                <ChevronRight className={`w-3.5 h-3.5 text-[#8c8c8c] transition-transform shrink-0 ${isExpanded ? 'rotate-90' : ''}`} />
                                <input
                                  type="checkbox"
                                  checked={allInProjectSelected}
                                  ref={el => { if (el) el.indeterminate = someInProjectSelected }}
                                  onChange={() => toggleProject(pi)}
                                  onClick={e => e.stopPropagation()}
                                  className="w-3.5 h-3.5 accent-[#1890ff] shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-0.5">
                                    <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${allInProjectSelected ? 'bg-[#1890ff] text-white' : 'bg-[#e6f7ff] text-[#1890ff]'}`}>
                                      {link.productCode}
                                    </span>
                                    <span className="text-[11px] text-[#333] font-medium truncate">{link.productName}</span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[10px] text-[#8c8c8c]">
                                    <span>项目：{link.projectNo}</span>
                                    <span>·</span>
                                    <span>{link.baseName}</span>
                                    <span>·</span>
                                    <span>共 {link.machineCount} 台</span>
                                  </div>
                                </div>
                                <span className="text-[10px] text-[#8c8c8c] shrink-0">
                                  已选 {selectedInProject}/{link.machines.length}
                                </span>
                              </div>

                              {/* 展开的机台列表 */}
                              {isExpanded && (
                                <div className="border-t border-[#e8e8e8]">
                                  <table className="w-full text-[11px]">
                                    <thead className="bg-[#f5f5f5]">
                                      <tr>
                                        <th className="w-8 py-1.5 border-b border-[#e8e8e8]"></th>
                                        <th className="px-2 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">机台编号</th>
                                        <th className="px-2 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">机型</th>
                                        <th className="px-2 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">部位</th>
                                        <th className="px-2 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">模块</th>
                                        <th className="px-2 py-1.5 text-left font-medium text-[#8c8c8c] border-b border-[#e8e8e8] whitespace-nowrap">变更类型</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {link.machines.map((machine, mi) => {
                                        const key = machineKey(pi, mi)
                                        const isChecked = selectedLinkRows.has(key)
                                        return (
                                          <tr
                                            key={mi}
                                            className={`border-t border-[#f0f0f0] cursor-pointer transition-colors ${isChecked ? 'bg-[#f0f8ff]' : 'hover:bg-[#fafafa]'}`}
                                            onClick={() => toggleMachine(pi, mi)}
                                          >
                                            <td className="py-1.5 text-center">
                                              <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => toggleMachine(pi, mi)}
                                                onClick={e => e.stopPropagation()}
                                                className="w-3 h-3 accent-[#1890ff]"
                                              />
                                            </td>
                                            <td className="px-2 py-1.5 font-medium text-[#262626]">{machine.machineNo}</td>
                                            <td className="px-2 py-1.5 text-[#595959]">{machine.machineType}</td>
                                            <td className="px-2 py-1.5 text-[#666]">{machine.position}</td>
                                            <td className="px-2 py-1.5 text-[#666]">{machine.module}</td>
                                            <td className="px-2 py-1.5">
                                              <span className="px-1 py-0.5 bg-[#fff7e6] text-[#fa8c16] rounded text-[10px]">{machine.changeType}</span>
                                            </td>
                                          </tr>
                                        )
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-[#8c8c8c]">
                        <Search className="w-10 h-10 mb-2 text-[#d9d9d9]" />
                        <p className="text-xs">该物料暂无关联的成品整机</p>
                        <p className="text-[10px] mt-1 text-[#bfbfbf]">仍可点击确认添加至影响物料列表</p>
                      </div>
                    )}
                  </div>

                  {/* 底部操作 */}
                  <div className="px-4 py-2.5 border-t bg-[#fafafa] shrink-0 flex items-center justify-between">
                    <span className="text-[11px] text-[#8c8c8c]">已选 {selectedMachineCount} 台机台</span>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="text-[11px] h-7 px-3" onClick={() => { setPendingMaterial(null); setPendingLinks([]); setSelectedLinkRows(new Set()); setExpandedProducts(new Set()) }}>
                        取消
                      </Button>
                      <Button size="sm" className="text-[11px] h-7 px-3 bg-[#1890ff] hover:bg-[#096dd9]" onClick={handleConfirmLinkedInfo}>
                        确认添加
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-[#8c8c8c]">
                  <Package className="w-10 h-10 mb-2 text-[#d9d9d9]" />
                  <p className="text-xs">从左侧选择物料</p>
                  <p className="text-xs mt-1 text-[#bfbfbf]">选中后将在此显示关联的成品项目和机台</p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="px-5 py-3 border-t shrink-0">
            <Button variant="outline" size="sm" onClick={() => { setShowMaterialSelectDialog(false); setPendingMaterial(null); setPendingLinks([]); setSelectedLinkRows(new Set()); setMaterialSearch('') }}>
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 问题选择弹窗（附表行内，保留兼容性） */}
      <IssueSelectDialog
        open={showIssueSelectDialog}
        onOpenChange={setShowIssueSelectDialog}
        onConfirm={(issue: IssueItem) => {
          updateEditingField('issueNo', issue.reformNo)
          updateEditingField('issueName', issue.issueName || '')
          updateEditingField('projectNo', issue.projectNo || '')
          updateEditingField('baseName', issue.projectBase || '')
        }}
      />

      {/* 顶层问题选择弹窗：选后同步 headerIssueNo/headerIssueName/headerProjectNo/headerBaseName，并同步所有附表行 */}
      <IssueSelectDialog
        open={showHeaderIssueDialog}
        onOpenChange={setShowHeaderIssueDialog}
        onConfirm={(issue: IssueItem) => {
          const issueNo = issue.reformNo
          const issueName = issue.issueName || ''
          const projectNo = issue.projectNo || ''
          const baseName = issue.projectBase || ''
          setFormData(prev => ({
            ...prev,
            headerIssueNo: issueNo,
            headerIssueName: issueName,
            headerProjectNo: projectNo,
            headerBaseName: baseName,
            // 同步更新所有已有附表行
            detailTableRows: prev.detailTableRows.map(r => ({
              ...r,
              issueNo,
              issueName,
              projectNo,
              baseName,
            })),
          }))
        }}
      />

      {/* 物料编码选择弹窗 */}
      <MaterialSelectDialog
        open={showMaterialCodeDialog}
        onOpenChange={setShowMaterialCodeDialog}
        selected={editingRowData?.materialCode ? [editingRowData.materialCode] : []}
        onConfirm={(items: MaterialItem[]) => {
          if (items.length > 0) {
            updateEditingField('materialCode', items.map(i => i.materialCode).join(', '))
          }
        }}
      />

      {/* 影响分析弹窗 */}
      <ImpactAnalysisDialog
        open={impactDialogOpen}
        onOpenChange={setImpactDialogOpen}
        row={impactDialogRow}
      />

      {/* 项目号选择弹窗 */}
      <ProjectSelectDialog
        open={showProjectSelectDialog}
        onOpenChange={setShowProjectSelectDialog}
        onConfirm={(project: ProjectItem) => {
          updateEditingField('projectNo', project.projectNo)
          updateEditingField('baseName', project.baseName)
          updateEditingField('machineCount', project.machineCount)
        }}
      />

      {/* 抄送人选择弹窗 */}
      <PersonSelectDialog
        open={showCcDialog}
        onOpenChange={setShowCcDialog}
        title="选择抄送人"
        multiple={true}
        selected={ccPersons}
        onConfirm={setCcPersons}
      />

      {/* 指定审批人选择弹窗 */}
      <PersonSelectDialog
        open={showApproverDialog}
        onOpenChange={setShowApproverDialog}
        title="选择指定审批人"
        multiple={true}
        selected={approvers}
        onConfirm={setApprovers}
      />

    </>
  )
}
