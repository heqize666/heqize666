"use client"

import { useState, useMemo } from "react"
import {
  X, ChevronRight, ChevronDown, FileText, Package, 
  AlertCircle, Minus, Download, GitCompare, RefreshCw, Search
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { useEBOMStore } from "@/lib/ebom-store"
import { 
  type EBOMRecord, 
  type BOMItem,
} from "@/lib/ebom-types"
import { type ChangeRequest, type ChangeType, type ChangePriority, type ChangeCategory, categoryMap, priorityMap, statusMap } from "@/lib/change-types"
import { useChangeStore } from "@/lib/change-store"
import { ECRDetailDialog } from "@/components/change/ecr-detail-dialog"
import { useWorkflowStore, type BOMDiffItem } from "@/lib/workflow-store"

// BOM版本差异类型
type DiffType = 'added' | 'removed' | 'modified' | 'unchanged'

// 差异项
interface DiffItem {
  id: string
  type: DiffType
  parentName: string
  partCode: string
  partName: string
  specModel: string
  material: string
  surfaceTreatment: string
  heatTreatment: string
  numerator: number
  denominator: number
  affectedQty: number
  changeReason: string
  erpVersion: string
  revisionVersion: string
  engineerRemark: string
  upgradeStatus: string
  productionStatus: string
  beforeValue?: string
  afterValue?: string
}

// 树节点
interface TreeNode {
  id: string
  code: string
  name: string
  status: string
  version: string
  quantity: number
  children: TreeNode[]
  expanded?: boolean
  diffType?: DiffType
}

interface SubmitDialogProps {
  open: boolean
  onClose: () => void
  record: EBOMRecord
  bomItems: BOMItem[]
  onSubmit: (data: {
    generateECR: boolean
    ecrData?: {
      applicant: string
      designer: string
      ecnResponsible: string
      changeType: ChangeCategory
      changeReason: string
      urgency: ChangePriority
    }
    diffItems: DiffItem[]
  }) => void
}

export function SubmitDialog({ open, onClose, record, bomItems, onSubmit }: SubmitDialogProps) {
  // 变更单信息
  const [applicant, setApplicant] = useState("admin")
  const [designer, setDesigner] = useState("admin")
  const [ecnResponsible, setEcnResponsible] = useState("")
  const [changeType, setChangeType] = useState<ChangeCategory | "">("")
  const [changeReason, setChangeReason] = useState("")
  const [urgency, setUrgency] = useState<ChangePriority>("medium")
  
  // 版本对比
  const [currentVersion] = useState(record.processVersion || "V1.1")
  const [compareVersion, setCompareVersion] = useState("V1.0")
  const [hasSelectedCompare, setHasSelectedCompare] = useState(true)
  
  // 树节点展开状态
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['root-current', 'root-compare']))
  
  // 差异项选中状态
  const [selectedDiffIds, setSelectedDiffIds] = useState<Set<string>>(new Set())
  
  // 影响分析弹窗状态
  const [showImpactAnalysis, setShowImpactAnalysis] = useState(false)
  
  // 机台列表抽屉状态
  const [showMachineDrawer, setShowMachineDrawer] = useState(false)
  const [selectedProject, setSelectedProject] = useState<{id: string, name: string} | null>(null)
  
  // 选中的机台（按项目号分组存储）
  const [selectedMachines, setSelectedMachines] = useState<Record<string, Set<string>>>({})
  
  // 已确认的机台数据（用于传递给ECN）
  const [confirmedMachineData, setConfirmedMachineData] = useState<{
    projectId: string
    productName: string
    machines: { id: string; machineNo: string; machineName: string; location: string; status: string }[]
  }[]>([])
  
  // 确认影响分析选择
  const handleConfirmImpactAnalysis = () => {
    const confirmed: typeof confirmedMachineData = []
    const productNames: Record<string, string> = {
      'PRJ-2024-001': 'KCE101自动化设备',
      'PRJ-2024-002': 'KCE102半自动设备',
      'PRJ-2024-003': 'AT197-T2镜像操作门组件',
    }
    
    Object.entries(selectedMachines).forEach(([projectId, machineIds]) => {
      if (machineIds.size > 0) {
        const machines = (machineData[projectId] || []).filter(m => machineIds.has(m.id))
        confirmed.push({
          projectId,
          productName: productNames[projectId] || projectId,
          machines,
        })
      }
    })
    
    setConfirmedMachineData(confirmed)
    setShowImpactAnalysis(false)
  }
  
  // 切换机台选择
  const toggleMachineSelect = (projectId: string, machineId: string) => {
    setSelectedMachines(prev => {
      const projectMachines = prev[projectId] || new Set()
      const newSet = new Set(projectMachines)
      if (newSet.has(machineId)) {
        newSet.delete(machineId)
      } else {
        newSet.add(machineId)
      }
      return { ...prev, [projectId]: newSet }
    })
  }
  
  // 全选/取消全选当前项目的机台
  const toggleAllMachines = (projectId: string) => {
    const machines = machineData[projectId] || []
    const currentSelected = selectedMachines[projectId] || new Set()
    const allSelected = machines.every(m => currentSelected.has(m.id))
    
    if (allSelected) {
      setSelectedMachines(prev => ({ ...prev, [projectId]: new Set() }))
    } else {
      setSelectedMachines(prev => ({ ...prev, [projectId]: new Set(machines.map(m => m.id)) }))
    }
  }
  
  // 确认选择机台
  const confirmMachineSelection = () => {
    // 这里可以将选中的机台数据传递给父组件或存储
    console.log('[v0] 选中的机台:', selectedMachines)
    setShowMachineDrawer(false)
  }
  
  // 模拟机台数据
  const machineData: Record<string, {id: string, machineNo: string, machineName: string, location: string, status: string}[]> = {
    'PRJ-2024-001': [
      { id: 'm1', machineNo: 'MC-001', machineName: 'KCE101-1号机', location: '深圳工厂A车间', status: '运行中' },
      { id: 'm2', machineNo: 'MC-002', machineName: 'KCE101-2号机', location: '深圳工厂A车间', status: '运行中' },
      { id: 'm3', machineNo: 'MC-003', machineName: 'KCE101-3号机', location: '深圳工厂B车间', status: '维护中' },
    ],
    'PRJ-2024-002': [
      { id: 'm4', machineNo: 'MC-101', machineName: 'KCE102-1号机', location: '东莞工厂', status: '运行中' },
      { id: 'm5', machineNo: 'MC-102', machineName: 'KCE102-2号机', location: '东莞工厂', status: '停机' },
    ],
    'PRJ-2024-003': [
      { id: 'm6', machineNo: 'MC-201', machineName: 'AT197-1号机', location: '苏州工厂', status: '运行中' },
      { id: 'm7', machineNo: 'MC-202', machineName: 'AT197-2号机', location: '苏州工厂', status: '运行中' },
      { id: 'm8', machineNo: 'MC-203', machineName: 'AT197-3号机', location: '苏州工厂', status: '调试中' },
      { id: 'm9', machineNo: 'MC-204', machineName: 'AT197-4号机', location: '苏州工厂', status: '运行中' },
    ],
  }
  
  // 打开机台列表抽屉
  const handleOpenMachineDrawer = (projectId: string, productName: string) => {
    setSelectedProject({ id: projectId, name: productName })
    setShowMachineDrawer(true)
  }
  
  // 关联ECR状态
  const [showECRSelectDialog, setShowECRSelectDialog] = useState(false)
  const [previewECR, setPreviewECR] = useState<ChangeRequest | null>(null)
  const [linkedECR, setLinkedECR] = useState<{id: string, changeNo: string, title: string} | null>(null)
  const [ecrSearchKeyword, setEcrSearchKeyword] = useState('')

  // 从 change-store 读取所有ECR单作为可关联来源
  const { changes, addChange, addAffectedItem, addRelation, submitChange } = useChangeStore()
  const publishedECRList = useMemo(() =>
    changes.filter(c => c.changeType === 'ECR'),
    [changes]
  )

  // 搜索过滤后的列表
  const filteredECRList = useMemo(() => {
    const kw = ecrSearchKeyword.trim().toLowerCase()
    if (!kw) return publishedECRList
    return publishedECRList.filter(ecr =>
      ecr.changeNo.toLowerCase().includes(kw) ||
      ecr.title.toLowerCase().includes(kw) ||
      ecr.requestor.toLowerCase().includes(kw)
    )
  }, [publishedECRList, ecrSearchKeyword])

  // 选择ECR
  const handleSelectECR = (ecr: ChangeRequest) => {
    setLinkedECR({ id: ecr.id, changeNo: ecr.changeNo, title: ecr.title })
    setShowECRSelectDialog(false)
  }
  // 获取工作流store
  const { createWorkflow, linkECR } = useWorkflowStore()
  // 获取EBOM store
  const { submitBOM } = useEBOMStore()
  
  // 保存提交 - 生成ECN变更单
  const handleSaveSubmit = () => {
    // 生成ECN变更单
    // 将 DiffItem[] 转换为 BOMDiffItem[] 存入 ECN
    const bomDiffItems: BOMDiffItem[] = diffItems
      .filter(d => selectedDiffIds.has(d.id))
      .map((d, i) => ({
        id: `diff-${Date.now()}-${i}`,
        type: d.type === 'added' ? 'add' : d.type === 'removed' ? 'delete' : 'modify',
        parentName: d.parentName,
        partNo: d.partCode,
        partName: d.partName,
        specModel: d.specModel,
        material: d.material,
        surfaceTreatment: d.surfaceTreatment,
        heatTreatment: d.heatTreatment,
        numerator: d.numerator,
        denominator: d.denominator,
        affectedQty: d.affectedQty,
        changeReason: d.changeReason || changeReason,
        erpVersion: d.erpVersion,
        revision: d.revisionVersion,
        engineerRemark: d.engineerRemark,
        purchaseStatus: d.upgradeStatus,
        productionStatus: d.productionStatus,
        beforeValue: d.beforeValue,
        afterValue: d.afterValue,
      }))

    const newECN = addChange({
      changeType: 'ECN',
      title: `BOM变更-${record.materialCode}-${record.materialName}`,
      description: `变更原因: ${changeReason}\n变更类型: ${changeType}\n紧急程度: ${urgency}\n\n变更明细: ${bomDiffItems.length}项`,
      category: 'design',
      priority: urgency === '紧急' ? 'urgent' : urgency === '高' ? 'high' : 'medium',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      affectedParts: bomDiffItems.map(item => item.partNo),
      requestor: applicant || '当前用户',
      department: '工程部',
      reviewer: ecnResponsible || '',
      approver: '',
      implementor: designer || '',
      // 关联ECR信息
      linkedECR: linkedECR?.changeNo,
      bomMaterialCode: record.materialCode,
      bomMaterialName: record.materialName,
      // 影响机台信息
      affectedMachines: confirmedMachineData,
      // 变更明细（来自EBOM差异）
      diffItems: bomDiffItems,
    })
    
    // 添加变更明细到影响项
    diffItems.forEach(item => {
      addAffectedItem(newECN.id, {
        partNo: item.partCode,
        partName: item.partName,
        revision: item.newVersion || item.oldVersion || '-',
        changeContent: getDiffTypeStyle(item.type).label,
        beforeValue: item.oldVersion || '-',
        afterValue: item.newVersion || '-',
      })
    })
    
    // 如果关联了ECR，添加关联关系
    if (linkedECR) {
      addRelation({
        sourceNo: linkedECR.changeNo,
        sourceType: 'ECR',
        targetNo: newECN.changeNo,
        targetType: 'ECN',
        relationType: 'converted_to',
      })
    }
    
    // 提交变更单，进入审批流程
    submitChange(newECN.id)
    
    // 更新EBOM状态为待审核
    submitBOM(record.id)
    
    // 关闭弹窗
    onClose()
  }

  // 模拟当前版本BOM树结构
  const currentTree: TreeNode = useMemo(() => ({
    id: 'root-current',
    code: record.materialCode,
    name: `${record.materialName} ${currentVersion}`,
    status: '驳回',
    version: currentVersion,
    quantity: 1,
    expanded: true,
    children: [
      {
        id: 'c1',
        code: '1401130466',
        name: '测试变更BOM展开260206',
        status: '驳回',
        version: 'V9.0',
        quantity: 1,
        diffType: 'modified',
        children: [
          {
            id: 'c1-1',
            code: '1401021120',
            name: 'KCE101定位吸盘固定块',
            status: '待审',
            version: 'V6.0',
            quantity: 1,
            diffType: 'added',
            children: [
              { id: 'c1-1-1', code: '2403010186', name: '双轴气缸', status: '', version: '', quantity: 1, children: [] },
              { id: 'c1-1-2', code: '1301047160', name: '垫块', status: '', version: '', quantity: 3, children: [] },
              { id: 'c1-1-3', code: '1301047163', name: '垫块', status: '', version: '', quantity: 1, children: [] },
            ]
          },
          {
            id: 'c1-2',
            code: '1301065863',
            name: 'KCE101-C-T2 底部导轨固定板',
            status: '',
            version: '',
            quantity: 1,
            children: []
          },
          {
            id: 'c1-3',
            code: '1401023980',
            name: 'KCE101-C-T2上机罩组件',
            status: '待审',
            version: 'V8.0',
            quantity: 1,
            diffType: 'modified',
            children: [
              { id: 'c1-3-1', code: '1301065105', name: 'KCE101-C-T2 PC固定板2', status: '', version: '', quantity: 1, children: [] },
              {
                id: 'c1-3-2',
                code: '1401020742',
                name: 'AT197-T2镜像操作门组件',
                status: '已发布',
                version: 'V8.0',
                quantity: 1,
                children: [
                  {
                    id: 'c1-3-2-1',
                    code: '1401024227',
                    name: 'KCE101-C-T2 产品定位吸附组件',
                    status: '已发布',
                    version: 'V5.0',
                    quantity: 1,
                    children: [
                      { id: 'c1-3-2-1-1', code: '1301047142', name: '滑块固定板', status: '', version: '', quantity: 1, children: [] },
                      { id: 'c1-3-2-1-2', code: '2403010165', name: '迷你气缸', status: '', version: '', quantity: 1, children: [] },
                    ]
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }), [record, currentVersion])

  // 模拟对比版本的BOM树结构
  const compareTree: TreeNode = useMemo(() => ({
    id: 'root-compare',
    code: record.materialCode,
    name: `${record.materialName} ${compareVersion}`,
    status: '已发布',
    version: compareVersion,
    quantity: 1,
    expanded: true,
    children: [
      {
        id: 'p1',
        code: '1401130466',
        name: '测试变更BOM展开260206',
        status: '已发布',
        version: 'V9.0',
        quantity: 1,
        children: [
          {
            id: 'p1-1',
            code: '1301065863',
            name: 'KCE101-C-T2 底部导轨固定板',
            status: '',
            version: '',
            quantity: 1,
            children: []
          },
          {
            id: 'p1-2',
            code: '1401023980',
            name: 'KCE101-C-T2上机罩组件',
            status: '已发布',
            version: 'V5.0',
            quantity: 2,
            children: [
              { id: 'p1-2-1', code: '1301065105', name: 'KCE101-C-T2 PC固定板2', status: '', version: '', quantity: 1, children: [] },
              {
                id: 'p1-2-2',
                code: '1401020742',
                name: 'AT197-T2镜像操作门组件',
                status: '已发布',
                version: 'V8.0',
                quantity: 1,
                children: [
                  {
                    id: 'p1-2-2-1',
                    code: '1401024227',
                    name: 'KCE101-C-T2 产品定位吸附组件',
                    status: '已发布',
                    version: 'V5.0',
                    quantity: 1,
                    children: [
                      { id: 'p1-2-2-1-1', code: '1301047142', name: '滑块固定板', status: '', version: '', quantity: 1, children: [] },
                      { id: 'p1-2-2-1-2', code: '2403010165', name: '迷你气缸', status: '', version: '', quantity: 1, children: [] },
                      { id: 'p1-2-2-1-3', code: '1301047147', name: '气缸固定块', status: '', version: '', quantity: 1, diffType: 'removed', children: [] },
                    ]
                  },
                  { id: 'p1-2-2-2', code: '1401130415', name: '产品定位组件', status: '已发布', version: 'V5.0', quantity: 1, diffType: 'removed', children: [
                    { id: 'p1-2-2-2-1', code: '2101010046', name: '导向轴', status: '', version: '', quantity: 2, children: [] },
                    { id: 'p1-2-2-2-2', code: '2406010023', name: '硅胶吸盘', status: '', version: '', quantity: 10, children: [] },
                  ] }
                ]
              }
            ]
          }
        ]
      }
    ]
  }), [record, compareVersion])

  // 计算差异项
  const diffItems: DiffItem[] = useMemo(() => [
    {
      id: 'd1',
      type: 'added',
      parentName: '测试变更BOM��开260206',
      partCode: '1401021120',
      partName: 'KCE101定位吸盘固定块',
      specModel: '',
      material: '铝合金',
      surfaceTreatment: '阳极氧化',
      heatTreatment: '',
      numerator: 1,
      denominator: 1,
      affectedQty: 1,
      changeReason: '新增零部件',
      erpVersion: 'V1.0',
      revisionVersion: 'V6.0',
      engineerRemark: '',
      upgradeStatus: '',
      productionStatus: '',
    },
    {
      id: 'd2',
      type: 'modified',
      parentName: 'KCE101-C-T2上机罩组件',
      partCode: '1401023980',
      partName: 'KCE101-C-T2上机罩组件',
      specModel: '',
      material: '',
      surfaceTreatment: '',
      heatTreatment: '',
      numerator: 1,
      denominator: 1,
      affectedQty: 1,
      changeReason: '版本升级',
      erpVersion: 'V1.0',
      revisionVersion: 'V8.0',
      engineerRemark: '',
      upgradeStatus: '',
      productionStatus: '',
      beforeValue: 'V5.0 数量:2',
      afterValue: 'V8.0 数量:1',
    },
    {
      id: 'd3',
      type: 'removed',
      parentName: '产品定位吸附组件',
      partCode: '1301047147',
      partName: '气缸固定块',
      specModel: '',
      material: '45#钢',
      surfaceTreatment: '镀锌',
      heatTreatment: '',
      numerator: 1,
      denominator: 1,
      affectedQty: 1,
      changeReason: '删除零部件',
      erpVersion: '',
      revisionVersion: '',
      engineerRemark: '',
      upgradeStatus: '',
      productionStatus: '',
    },
    {
      id: 'd4',
      type: 'removed',
      parentName: 'AT197-T2镜像操作门组件',
      partCode: '1401130415',
      partName: '产品定位组件',
      specModel: '',
      material: '',
      surfaceTreatment: '',
      heatTreatment: '',
      numerator: 1,
      denominator: 1,
      affectedQty: 1,
      changeReason: '删除子装配',
      erpVersion: '',
      revisionVersion: 'V5.0',
      engineerRemark: '',
      upgradeStatus: '',
      productionStatus: '',
    },
  ], [])

  // 计算各版本的节点数量
  const currentCount = 50
  const compareCount = 45

  // 切换节点展开
  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes)
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId)
    } else {
      newExpanded.add(nodeId)
    }
    setExpandedNodes(newExpanded)
  }

  // 渲染树节点
  const renderTreeNode = (node: TreeNode, level: number = 0) => {
    const isExpanded = expandedNodes.has(node.id)
    const hasChildren = node.children && node.children.length > 0
    
    // 图标颜色
    const getIconColor = () => {
      if (node.diffType === 'added') return 'text-green-500'
      if (node.diffType === 'removed') return 'text-red-500'
      if (node.diffType === 'modified') return 'text-yellow-500'
      return 'text-yellow-400'
    }
    
    // 状态颜色
    const getStatusColor = (status: string) => {
      switch (status) {
        case '已发布': return 'text-green-600'
        case '待审': return 'text-orange-500'
        case '驳回': return 'text-red-500'
        default: return 'text-gray-500'
      }
    }

    return (
      <div key={node.id}>
        <div 
          className="flex items-center py-1 hover:bg-gray-50 cursor-pointer text-xs"
          style={{ paddingLeft: `${level * 16 + 4}px` }}
        >
          {hasChildren ? (
            <button 
              onClick={() => toggleNode(node.id)}
              className="w-4 h-4 flex items-center justify-center mr-1"
            >
              {isExpanded ? (
                <ChevronDown className="w-3 h-3 text-gray-400" />
              ) : (
                <ChevronRight className="w-3 h-3 text-gray-400" />
              )}
            </button>
          ) : (
            <span className="w-4 h-4 mr-1" />
          )}
          
          <Package className={`w-4 h-4 mr-1 ${getIconColor()}`} />
          
          <span className="text-gray-700">{node.code}</span>
          <span className="text-gray-500 ml-1">{node.name}</span>
          {node.quantity > 1 && (
            <span className="text-gray-400 ml-1">{node.quantity}</span>
          )}
          {node.status && (
            <span className={`ml-2 ${getStatusColor(node.status)}`}>
              {node.status}
            </span>
          )}
          {node.version && (
            <span className="text-gray-400 ml-1">---{node.version}</span>
          )}
        </div>
        
        {isExpanded && hasChildren && (
          <div>
            {node.children.map(child => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  // 差异类型颜色
  const getDiffTypeStyle = (type: DiffType) => {
    switch (type) {
      case 'added': return { bg: 'bg-green-50', text: 'text-green-600', label: '新增' }
      case 'removed': return { bg: 'bg-red-50', text: 'text-red-600', label: '删除' }
      case 'modified': return { bg: 'bg-yellow-50', text: 'text-yellow-600', label: '修改' }
      default: return { bg: 'bg-gray-50', text: 'text-gray-600', label: '-' }
    }
  }

  // 选择全部差异项
  const handleSelectAllDiff = (checked: boolean) => {
    if (checked) {
      setSelectedDiffIds(new Set(diffItems.map(d => d.id)))
    } else {
      setSelectedDiffIds(new Set())
    }
  }

  // 生成变更单并创建工作流
  const handleGenerateChange = () => {
    if (!changeType || !changeReason) {
      alert('请填写变更类型和变更原因')
      return
    }

    const selectedDiffs = diffItems.filter(d => selectedDiffIds.has(d.id))
    if (selectedDiffs.length === 0) {
      alert('请选择至少一个差异项')
      return
    }

    // 转换差异项为工作流格式
    const workflowDiffItems: BOMDiffItem[] = selectedDiffs.map(d => ({
      id: d.id,
      type: d.type === 'added' ? 'add' : d.type === 'removed' ? 'delete' : 'modify',
      parentName: d.parentName,
      partNo: d.partCode,
      partName: d.partName,
      specModel: d.specModel,
      material: d.material,
      surfaceTreatment: d.surfaceTreatment,
      heatTreatment: d.heatTreatment,
      numerator: d.numerator,
      denominator: d.denominator,
      affectedQty: d.affectedQty,
      changeReason: d.changeReason,
      erpVersion: d.erpVersion,
      revision: d.revisionVersion,
      engineerRemark: d.engineerRemark,
      purchaseStatus: d.upgradeStatus,
      productionStatus: d.productionStatus,
      beforeValue: d.beforeValue,
      afterValue: d.afterValue,
    }))

    // 1. 创建工作流实例
    const workflow = createWorkflow({
      workflowType: 'bom_change',
      title: `${record.materialName} BOM变更流程`,
      description: `${changeReason} - ${record.materialCode}`,
      creator: applicant,
      ebomId: record.id,
      diffItems: workflowDiffItems,
    })

    // 2. 创建ECR
    const ecr = addChange({
      changeType: 'ECR',
      title: `${record.materialName} BOM变更请求`,
      description: `变更原因: ${changeReason}\n变更类型: ${categoryMap[changeType]}\n紧急程度: ${priorityMap[urgency].label}`,
      category: changeType,
      priority: urgency,
      requestor: applicant,
      department: '研��部',
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      affectedParts: selectedDiffs.map(d => d.partCode),
      reviewer: ecnResponsible || '',
      approver: '',
      implementor: designer,
    })

    // 3. 为ECR添加影响项
    selectedDiffs.forEach(d => {
      addAffectedItem(ecr.id, {
        partNo: d.partCode,
        partName: d.partName,
        revision: d.revisionVersion,
        changeContent: d.changeReason,
        beforeValue: d.beforeValue || '',
        afterValue: d.afterValue || '',
      })
    })

    // 4. 关联ECR到工作流
    linkECR(workflow.id, ecr.id)

    alert(`已创建工作流[${workflow.id}]和ECR[${ecr.changeNo}]`)
  }

  // 保存并提交
  const handleSaveAndSubmit = () => {
    onSubmit({
      generateECR: selectedDiffIds.size > 0,
      ecrData: changeType && changeReason ? {
        applicant,
        designer,
        ecnResponsible,
        changeType,
        changeReason,
        urgency,
      } : undefined,
      diffItems: diffItems.filter(d => selectedDiffIds.has(d.id)),
    })
    onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white w-[95vw] h-[95vh] flex flex-col rounded-lg shadow-xl">
        {/* 头部 */}
        <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
          <h2 className="text-base font-medium text-gray-800">BOM提交审批</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-auto p-4">
          {/* 版本对比信息 */}
          <div className="border border-blue-200 rounded-lg mb-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border-b border-blue-200">
              <AlertCircle className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium text-blue-700">版本对比信息</span>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-8 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">当前版本</span>
                  <div className="flex items-center gap-1 px-3 py-1 bg-gray-100 rounded">
                    <FileText className="w-4 h-4 text-gray-400" />
                    <span className="text-sm">{currentVersion}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">对比版本</span>
                  <div className="flex items-center gap-1 px-3 py-1 bg-gray-100 rounded">
                    <GitCompare className="w-4 h-4 text-gray-400" />
                    <Select value={compareVersion} onValueChange={setCompareVersion}>
                      <SelectTrigger className="w-24 h-8 border-0 bg-transparent">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="V1.0">V1.0</SelectItem>
                        <SelectItem value="V0.9">V0.9</SelectItem>
                        <SelectItem value="V0.8">V0.8</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex-1" />
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <span className="text-sm text-gray-600">已选择对比版本</span>
                </div>
              </div>

              {/* 双栏树形结构 */}
              <div className="grid grid-cols-2 gap-4">
                {/* 当前版本结构 */}
                <div className="border rounded-lg">
                  <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border-b">
                    <Package className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-700">当前版本结构</span>
                    <span className="px-2 py-0.5 text-xs bg-red-500 text-white rounded-full">{currentCount}</span>
                  </div>
                  <div className="h-64 overflow-auto p-2">
                    {renderTreeNode(currentTree)}
                  </div>
                </div>

                {/* 对比版本结构 */}
                <div className="border rounded-lg">
                  <div className="flex items-center gap-2 px-3 py-2 bg-purple-50 border-b">
                    <Package className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-medium text-purple-700">对比版本结构</span>
                    <span className="px-2 py-0.5 text-xs bg-red-500 text-white rounded-full">{compareCount}</span>
                  </div>
                  <div className="h-64 overflow-auto p-2">
                    {renderTreeNode(compareTree)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 变更单信息 */}
          <div className="border border-blue-200 rounded-lg mb-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border-b border-blue-200">
              <FileText className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-medium text-blue-700">变更单信息</span>
            </div>
            <div className="p-4">
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-red-500">*</span>
                  <span className="text-sm text-gray-600 w-16">申请人</span>
                  <Select value={applicant} onValueChange={setApplicant}>
                    <SelectTrigger className="flex-1 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">admin</SelectItem>
                      <SelectItem value="张工">张工</SelectItem>
                      <SelectItem value="李工">��工</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-red-500">*</span>
                  <span className="text-sm text-gray-600 w-16">设计人</span>
                  <Select value={designer} onValueChange={setDesigner}>
                    <SelectTrigger className="flex-1 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">admin</SelectItem>
                      <SelectItem value="张工">张工</SelectItem>
                      <SelectItem value="李工">李工</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-20">ECN责任人</span>
                  <Select value={ecnResponsible} onValueChange={setEcnResponsible}>
                    <SelectTrigger className="flex-1 h-8">
                      <SelectValue placeholder="请选择ECN责任人" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="王经理">王经理</SelectItem>
                      <SelectItem value="李经理">李经理</SelectItem>
                      <SelectItem value="张经��">张经��</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-16">变更类型</span>
                  <Select value={changeType} onValueChange={(v) => setChangeType(v as ChangeCategory)}>
                    <SelectTrigger className="flex-1 h-8">
                      <SelectValue placeholder="请选择变更类型" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(categoryMap).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-16">变更原因</span>
                  <Select value={changeReason} onValueChange={setChangeReason}>
                    <SelectTrigger className="flex-1 h-8">
                      <SelectValue placeholder="请选择变更原因" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="设计优化">设计优化</SelectItem>
                      <SelectItem value="质量改进">质量改进</SelectItem>
                      <SelectItem value="成本降低">成本降低</SelectItem>
                      <SelectItem value="客户要求">客户要求</SelectItem>
                      <SelectItem value="工艺改进">工艺改进</SelectItem>
                      <SelectItem value="材料替代">材料替代</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 w-16">紧急程度</span>
                  <Select value={urgency} onValueChange={(v) => setUrgency(v as ChangePriority)}>
                    <SelectTrigger className="flex-1 h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(priorityMap).map(([key, { label }]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="flex items-center gap-2 pt-2 border-t">
                <Button 
                  size="sm" 
                  className="bg-[#4a90d9] hover:bg-[#357abd] text-white"
                  onClick={() => setShowImpactAnalysis(true)}
                >
                  <GitCompare className="w-4 h-4 mr-1" />
                  影响分析
                </Button>
                <Button 
                  size="sm" 
                  variant="outline"
                  className="border-[#fa8c16] text-[#fa8c16]"
                  onClick={() => setShowECRSelectDialog(true)}
                >
                  <FileText className="w-4 h-4 mr-1" />
                  关联ECR
                </Button>
                <Button 
                  size="sm" 
                  className="bg-[#52c41a] hover:bg-[#389e0d] text-white"
                  onClick={handleSaveSubmit}
                >
                  保存提交
                </Button>
                
                <div className="flex-1" />
                
                <Button 
                  size="sm" 
                  variant="outline"
                  className="border-[#722ed1] text-[#722ed1]"
                >
                  <RefreshCw className="w-4 h-4 mr-1" />
                  查看平BOM(展开)变更
                </Button>
              </div>
              
              {/* 已关联ECR显示 */}
              {linkedECR && (
                <div className="flex items-center gap-2 mt-2 p-2 bg-orange-50 border border-orange-200 rounded">
                  <FileText className="w-4 h-4 text-orange-500" />
                  <span className="text-sm text-gray-600">已关联ECR:</span>
                  <span className="text-sm font-medium text-orange-600">{linkedECR.changeNo}</span>
                  <span className="text-sm text-gray-500">- {linkedECR.title}</span>
                  <button 
                    className="ml-auto text-gray-400 hover:text-gray-600"
                    onClick={() => setLinkedECR(null)}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 变更明细 */}
          <div className="border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between px-4 py-2 bg-blue-50 border-b border-blue-200">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-500" />
                <span className="text-sm font-medium text-blue-700">变更明细</span>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" className="h-7 text-xs">
                  <Download className="w-3 h-3 mr-1" />
                  导出数据
                </Button>
                <span className="text-xs text-gray-500">填写格式:</span>
                <Button size="sm" className="h-7 text-xs bg-green-500 hover:bg-green-600 text-white">
                  批量
                </Button>
              </div>
            </div>
            <div className="overflow-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b w-8">
                      <Checkbox 
                        checked={selectedDiffIds.size === diffItems.length && diffItems.length > 0}
                        onCheckedChange={handleSelectAllDiff}
                      />
                    </th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b w-12">序号</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b w-16">类型</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">父项名称</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">零件编码</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">零件名称</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">规格型号</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">材质</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">表面处理</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">热处理</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b w-12">分子</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b w-12">分母</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b w-16">影响用量</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">变更原因</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">ERP版本</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">修订版</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">工程师备注</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">升版采购情况</th>
                    <th className="px-2 py-2 text-left font-medium text-gray-600 border-b">生产在制</th>
                  </tr>
                </thead>
                <tbody>
                  {diffItems.map((item, index) => {
                    const style = getDiffTypeStyle(item.type)
                    return (
                      <tr key={item.id} className={`border-b hover:bg-gray-50 ${style.bg}`}>
                        <td className="px-2 py-2">
                          <Checkbox 
                            checked={selectedDiffIds.has(item.id)}
                            onCheckedChange={(checked) => {
                              const newSet = new Set(selectedDiffIds)
                              if (checked) {
                                newSet.add(item.id)
                              } else {
                                newSet.delete(item.id)
                              }
                              setSelectedDiffIds(newSet)
                            }}
                          />
                        </td>
                        <td className="px-2 py-2 text-gray-600">{index + 1}</td>
                        <td className="px-2 py-2">
                          <span className={`px-1.5 py-0.5 rounded text-xs ${style.text} ${style.bg} border`}>
                            {style.label}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-gray-700">{item.parentName}</td>
                        <td className="px-2 py-2 text-[#4a90d9]">{item.partCode}</td>
                        <td className="px-2 py-2 text-gray-700">{item.partName}</td>
                        <td className="px-2 py-2 text-gray-600">{item.specModel}</td>
                        <td className="px-2 py-2 text-gray-600">{item.material}</td>
                        <td className="px-2 py-2 text-gray-600">{item.surfaceTreatment}</td>
                        <td className="px-2 py-2 text-gray-600">{item.heatTreatment}</td>
                        <td className="px-2 py-2 text-gray-600">{item.numerator}</td>
                        <td className="px-2 py-2 text-gray-600">{item.denominator}</td>
                        <td className="px-2 py-2 text-gray-600">{item.affectedQty}</td>
                        <td className="px-2 py-2 text-gray-600">{item.changeReason}</td>
                        <td className="px-2 py-2 text-gray-600">{item.erpVersion}</td>
                        <td className="px-2 py-2 text-gray-600">{item.revisionVersion}</td>
                        <td className="px-2 py-2 text-gray-600">{item.engineerRemark}</td>
                        <td className="px-2 py-2 text-gray-600">{item.upgradeStatus}</td>
                        <td className="px-2 py-2 text-gray-600">{item.productionStatus}</td>
                      </tr>
                    )
                  })}
                  {diffItems.length === 0 && (
                    <tr>
                      <td colSpan={19} className="px-4 py-8 text-center text-gray-400">
                        暂无变更明细数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 影响分析弹窗 */}
      {showImpactAnalysis && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50">
          <div className="bg-white w-[80vw] h-[80vh] flex flex-col rounded-lg shadow-xl relative overflow-hidden">
            {/* 头部 */}
            <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50 shrink-0">
              <h2 className="text-base font-medium text-gray-800">影响分析 - 变更组件所属成品</h2>
              <button onClick={() => setShowImpactAnalysis(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 内容区 - 左右分栏布局 */}
            <div className="flex-1 flex overflow-hidden">
              {/* 左侧 - 成品列表 */}
              <div className="flex-1 flex flex-col overflow-hidden border-r">
                <div className="p-4 border-b bg-gray-50 shrink-0">
                  <div className="flex items-center gap-2 mb-1">
                    <AlertCircle className="w-4 h-4 text-blue-500" />
                    <span className="text-sm font-medium text-gray-700">变更影响的成品列表</span>
                  </div>
                  <p className="text-xs text-gray-500">点击项目号选择关联的机台</p>
                </div>
                
                <div className="flex-1 overflow-auto p-4">
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 text-left font-medium text-gray-600 border-b w-12">#</th>
                          <th className="px-3 py-2 text-left font-medium text-gray-600 border-b">项目号</th>
                          <th className="px-3 py-2 text-left font-medium text-gray-600 border-b">所属成品名称</th>
                          <th className="px-3 py-2 text-left font-medium text-gray-600 border-b">物料编码</th>
                          <th className="px-3 py-2 text-left font-medium text-gray-600 border-b">物料描述</th>
                          <th className="px-3 py-2 text-left font-medium text-gray-600 border-b w-20">已选机台</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diffItems.length > 0 ? (
                          <>
                            <tr className="hover:bg-gray-50">
                              <td className="px-3 py-2 border-b text-gray-500">1</td>
                              <td className="px-3 py-2 border-b">
                                <button 
                                  className="text-blue-600 hover:text-blue-800 hover:underline"
                                  onClick={() => handleOpenMachineDrawer('PRJ-2024-001', 'KCE101自动化设备')}
                                >
                                  PRJ-2024-001
                                </button>
                              </td>
                              <td className="px-3 py-2 border-b text-gray-700">KCE101自动化设备</td>
                              <td className="px-3 py-2 border-b text-blue-600">1302002373</td>
                              <td className="px-3 py-2 border-b text-gray-700">全自动生产线设备主体</td>
                              <td className="px-3 py-2 border-b">
                                {(selectedMachines['PRJ-2024-001']?.size || 0) > 0 ? (
                                  <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700">
                                    {selectedMachines['PRJ-2024-001'].size}台
                                  </span>
                                ) : (
                                  <span className="text-gray-400 text-xs">未选择</span>
                                )}
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-3 py-2 border-b text-gray-500">2</td>
                              <td className="px-3 py-2 border-b">
                                <button 
                                  className="text-blue-600 hover:text-blue-800 hover:underline"
                                  onClick={() => handleOpenMachineDrawer('PRJ-2024-002', 'KCE102半自动设备')}
                                >
                                  PRJ-2024-002
                                </button>
                              </td>
                              <td className="px-3 py-2 border-b text-gray-700">KCE102半自动设备</td>
                              <td className="px-3 py-2 border-b text-blue-600">1302002374</td>
                              <td className="px-3 py-2 border-b text-gray-700">半自动生产线设备主体</td>
                              <td className="px-3 py-2 border-b">
                                {(selectedMachines['PRJ-2024-002']?.size || 0) > 0 ? (
                                  <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700">
                                    {selectedMachines['PRJ-2024-002'].size}台
                                  </span>
                                ) : (
                                  <span className="text-gray-400 text-xs">未选择</span>
                                )}
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-3 py-2 border-b text-gray-500">3</td>
                              <td className="px-3 py-2 border-b">
                                <button 
                                  className="text-blue-600 hover:text-blue-800 hover:underline"
                                  onClick={() => handleOpenMachineDrawer('PRJ-2024-003', 'AT197-T2镜��操作门组件')}
                                >
                                  PRJ-2024-003
                                </button>
                              </td>
                              <td className="px-3 py-2 border-b text-gray-700">AT197-T2镜像操作门组件</td>
                              <td className="px-3 py-2 border-b text-blue-600">1302002375</td>
                              <td className="px-3 py-2 border-b text-gray-700">镜像操作门组件总成</td>
                              <td className="px-3 py-2 border-b">
                                {(selectedMachines['PRJ-2024-003']?.size || 0) > 0 ? (
                                  <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700">
                                    {selectedMachines['PRJ-2024-003'].size}台
                                  </span>
                                ) : (
                                  <span className="text-gray-400 text-xs">未选择</span>
                                )}
                              </td>
                            </tr>
                          </>
                        ) : (
                          <tr>
                            <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                              暂无变更明细，无法进行影响分析
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 右侧 - 已选机台汇总 */}
              <div className="w-[320px] flex flex-col overflow-hidden bg-gray-50">
                <div className="p-4 border-b bg-white shrink-0">
                  <div className="flex items-center gap-2 mb-1">
                    <Package className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium text-gray-700">已选择的机台</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    共选择 {Object.values(selectedMachines).reduce((sum, set) => sum + set.size, 0)} 台机台
                  </p>
                </div>

                <div className="flex-1 overflow-auto p-4">
                  {Object.entries(selectedMachines).map(([projectId, machineIds]) => {
                    if (machineIds.size === 0) return null
                    const machines = machineData[projectId] || []
                    const selectedList = machines.filter(m => machineIds.has(m.id))
                    
                    return (
                      <div key={projectId} className="mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-medium text-blue-600">{projectId}</span>
                          <span className="text-xs text-gray-500">{selectedList.length}台</span>
                        </div>
                        <div className="space-y-2">
                          {selectedList.map(machine => (
                            <div 
                              key={machine.id} 
                              className="p-2 bg-white rounded border border-gray-200 flex items-center justify-between"
                            >
                              <div>
                                <div className="text-sm font-medium text-gray-800">{machine.machineNo}</div>
                                <div className="text-xs text-gray-500">{machine.machineName}</div>
                              </div>
                              <button
                                className="text-gray-400 hover:text-red-500"
                                onClick={() => toggleMachineSelect(projectId, machine.id)}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })}

                  {Object.values(selectedMachines).every(set => set.size === 0) && (
                    <div className="text-center py-8">
                      <Package className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-sm text-gray-400">暂未选择机台</p>
                      <p className="text-xs text-gray-400 mt-1">点击左侧项目号选择机台</p>
                    </div>
                  )}
                </div>

                {/* 统计信息 */}
                <div className="p-4 border-t bg-white shrink-0">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 bg-blue-50 rounded">
                      <div className="text-gray-500">影响项目数</div>
                      <div className="text-lg font-semibold text-blue-600">
                        {Object.values(selectedMachines).filter(set => set.size > 0).length}
                      </div>
                    </div>
                    <div className="p-2 bg-green-50 rounded">
                      <div className="text-gray-500">影响机台数</div>
                      <div className="text-lg font-semibold text-green-600">
                        {Object.values(selectedMachines).reduce((sum, set) => sum + set.size, 0)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 底部按钮 */}
            <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50 shrink-0">
              <div className="text-sm text-gray-500">
                已选择 <span className="font-medium text-blue-600">{Object.values(selectedMachines).filter(set => set.size > 0).length}</span> 个项目，
                共 <span className="font-medium text-green-600">{Object.values(selectedMachines).reduce((sum, set) => sum + set.size, 0)}</span> 台机���
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => setShowImpactAnalysis(false)}
                >
                  取消
                </Button>
                <Button 
                  size="sm" 
                  variant="outline"
                  className="border-[#4a90d9] text-[#4a90d9]"
                >
                  <Download className="w-4 h-4 mr-1" />
                  导出报告
                </Button>
                <Button 
                  size="sm" 
                  className="bg-[#52c41a] hover:bg-[#389e0d] text-white"
                  onClick={handleConfirmImpactAnalysis}
                >
                  确认选择
                </Button>
              </div>
            </div>
          </div>

          {/* 机台列表右侧抽屉 */}
          {showMachineDrawer && selectedProject && (
            <div className="absolute right-0 top-0 h-full w-[400px] bg-white border-l shadow-xl flex flex-col z-10">
              {/* 抽屉头部 */}
              <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50 shrink-0">
                <div>
                  <h3 className="text-sm font-medium text-gray-800">机台列表</h3>
                  <p className="text-xs text-gray-500 mt-0.5">项目号: {selectedProject.id}</p>
                </div>
                <button 
                  onClick={() => setShowMachineDrawer(false)} 
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 抽屉内容 */}
              <div className="flex-1 overflow-auto p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-sm text-gray-600">所属成品: </span>
                    <span className="text-sm font-medium text-gray-800">{selectedProject.name}</span>
                  </div>
                  {/* 全选按钮 */}
                  <button
                    className="text-xs text-blue-600 hover:text-blue-800"
                    onClick={() => toggleAllMachines(selectedProject.id)}
                  >
                    {(machineData[selectedProject.id] || []).every(m => 
                      (selectedMachines[selectedProject.id] || new Set()).has(m.id)
                    ) ? '取消全选' : '全选'}
                  </button>
                </div>
                
                <div className="space-y-3">
                  {(machineData[selectedProject.id] || []).map((machine) => {
                    const isSelected = (selectedMachines[selectedProject.id] || new Set()).has(machine.id)
                    return (
                      <div 
                        key={machine.id} 
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          isSelected ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                        }`}
                        onClick={() => toggleMachineSelect(selectedProject.id, machine.id)}
                      >
                        <div className="flex items-center gap-3">
                          {/* 复选框 */}
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="w-4 h-4 text-blue-600 rounded border-gray-300"
                          />
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium text-gray-800">{machine.machineNo}</span>
                              <span className={`px-2 py-0.5 text-xs rounded ${
                                machine.status === '运行中' ? 'bg-green-50 text-green-600' : 
                                machine.status === '维护中' ? 'bg-yellow-50 text-yellow-600' :
                                machine.status === '调试中' ? 'bg-blue-50 text-blue-600' :
                                'bg-red-50 text-red-600'
                              }`}>
                                {machine.status}
                              </span>
                            </div>
                            <div className="text-sm text-gray-700">{machine.machineName}</div>
                            <div className="text-xs text-gray-500 mt-1">{machine.location}</div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {(machineData[selectedProject.id] || []).length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    暂无机台数据
                  </div>
                )}
              </div>

              {/* 抽屉底部 */}
              <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50 shrink-0">
                <span className="text-sm text-gray-500">
                  已选 {(selectedMachines[selectedProject.id] || new Set()).size} / {(machineData[selectedProject.id] || []).length} 台
                </span>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => setShowMachineDrawer(false)}
                  >
                    取消
                  </Button>
                  <Button 
                    size="sm" 
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={confirmMachineSelection}
                  >
                    确认选择
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ECR选择弹窗：左侧列表 + 右侧详情预览 */}
      {showECRSelectDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50">
          <div className="bg-white w-[90vw] h-[88vh] flex flex-col rounded-lg shadow-xl overflow-hidden">
            {/* 头部 */}
            <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50 shrink-0">
              <h2 className="text-base font-medium text-gray-800">选择关联ECR</h2>
              <button
                onClick={() => { setShowECRSelectDialog(false); setPreviewECR(null); setEcrSearchKeyword('') }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 主体：左列表 + 右详情 */}
            <div className="flex flex-1 min-h-0">
              {/* 左侧：ECR列表 */}
              <div className="w-[280px] shrink-0 flex flex-col border-r">
                <div className="px-3 py-2.5 border-b bg-[#fafafa] space-y-2">
                  <p className="text-xs text-[#8c8c8c]">选择ECR单可在右侧预览详情</p>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 border rounded-md border-[#d9d9d9] focus-within:border-[#1890ff] bg-white transition-colors">
                    <Search className="w-3.5 h-3.5 text-[#8c8c8c] shrink-0" />
                    <input
                      type="text"
                      placeholder="搜索单号、标题、申请人..."
                      value={ecrSearchKeyword}
                      onChange={e => setEcrSearchKeyword(e.target.value)}
                      className="flex-1 text-xs outline-none bg-transparent placeholder:text-[#bfbfbf]"
                    />
                    {ecrSearchKeyword && (
                      <button
                        onClick={() => setEcrSearchKeyword('')}
                        className="text-[#8c8c8c] hover:text-[#595959]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-[#bfbfbf]">
                    共 {filteredECRList.length} 条{ecrSearchKeyword ? `（已过滤，总计 ${publishedECRList.length} 条）` : ''}
                  </p>
                </div>
                <div className="flex-1 overflow-auto p-2 space-y-1.5">
                  {filteredECRList.length === 0 ? (
                    <div className="text-center py-8 text-[#8c8c8c] text-xs">
                      {ecrSearchKeyword ? `未找到包含"${ecrSearchKeyword}"的ECR单` : 'ECR管理页面暂无ECR单'}
                    </div>
                  ) : (
                    filteredECRList.map((ecr) => {
                      const statusInfo = statusMap[ecr.status]
                      const isConfirmed = linkedECR?.id === ecr.id
                      const isPreviewing = previewECR?.id === ecr.id
                      return (
                        <div
                          key={ecr.id}
                          className={`p-2.5 border rounded-lg cursor-pointer transition-all select-none ${
                            isConfirmed
                              ? 'border-blue-400 bg-blue-50'
                              : isPreviewing
                              ? 'border-[#1890ff] bg-[#e6f7ff]'
                              : 'border-[#e8e8e8] hover:border-[#91d5ff] hover:bg-[#fafafa]'
                          }`}
                          onClick={() => setPreviewECR(ecr)}
                        >
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="text-[11px] font-medium text-[#1890ff] truncate">{ecr.changeNo}</span>
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded shrink-0"
                              style={{ color: statusInfo?.color, backgroundColor: statusInfo?.bgColor }}
                            >
                              {statusInfo?.label ?? ecr.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#333] truncate">{ecr.title}</div>
                          <div className="text-[10px] text-[#8c8c8c] mt-0.5">{ecr.requestor} · {ecr.createDate}</div>
                          {isConfirmed && (
                            <div className="mt-1 text-[9px] text-blue-500 font-medium">已关联</div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {/* 右侧：ECR详情预览 */}
              <div className="flex-1 min-w-0 flex flex-col">
                {previewECR ? (
                  <>
                    {/* 复用 ECRDetailDialog 内容区（不含弹窗外框） */}
                    <div className="flex-1 overflow-hidden">
                      <ECRDetailDialog
                        open={true}
                        item={previewECR as ChangeRequest}
                        onClose={() => setPreviewECR(null)}
                        embedded={true}
                      />
                    </div>
                    {/* 底部确认按钮 */}
                    <div className="px-4 py-3 border-t bg-[#fafafa] shrink-0 flex items-center justify-between">
                      <span className="text-xs text-[#8c8c8c]">
                        当前预览：<span className="text-[#1890ff] font-medium">{previewECR.changeNo}</span> {previewECR.title}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs h-7"
                          onClick={() => { setShowECRSelectDialog(false); setPreviewECR(null) }}
                        >
                          取消
                        </Button>
                        <Button
                          size="sm"
                          className="text-xs h-7 bg-[#1890ff] hover:bg-[#096dd9]"
                          onClick={() => { handleSelectECR(previewECR); setPreviewECR(null) }}
                        >
                          确认关联此ECR
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-[#8c8c8c]">
                    <FileText className="w-12 h-12 mb-3 text-[#d9d9d9]" />
                    <p className="text-sm">点击左侧ECR单预览详情</p>
                    <p className="text-xs mt-1 text-[#bfbfbf]">预览后点击"确认关联"完成绑定</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
