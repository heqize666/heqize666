// 物料数据类型
export interface Material {
  id: string
  materialCode: string
  materialName: string
  specification: string
  brand: string
  material: string
  surfaceTreatment: string
  heatTreatment: string
  oldMaterialCode: string
}

// 菜单项类型
export interface MenuItem {
  id: string
  label: string
  icon: string
  children?: MenuItem[]
}

// 标签页类型
export interface Tab {
  id: string
  label: string
  icon?: string
  closable?: boolean
}

// 模拟物料数据
export const mockMaterials: Material[] = [
  {
    id: '1',
    materialCode: '1402000821',
    materialName: 'SMC气源模组-300系列',
    specification: '',
    brand: '',
    material: '',
    surfaceTreatment: '',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '2',
    materialCode: '1302002375',
    materialName: '汇流板',
    specification: '',
    brand: '',
    material: 'AL 6061',
    surfaceTreatment: '120目喷...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '3',
    materialCode: '1402000820',
    materialName: '分气模块',
    specification: '',
    brand: '',
    material: '',
    surfaceTreatment: '',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '4',
    materialCode: '1302002374',
    materialName: '配电板',
    specification: '',
    brand: '',
    material: '镀锌板',
    surfaceTreatment: '',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '5',
    materialCode: '1302002373',
    materialName: '风扇门',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '6',
    materialCode: '1302002372',
    materialName: '下机架顶封板2',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '7',
    materialCode: '1302002371',
    materialName: '支撑钣金',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '8',
    materialCode: '1302002370',
    materialName: '门',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '9',
    materialCode: '1402000819',
    materialName: '下门2',
    specification: '',
    brand: '',
    material: '冷板QT235',
    surfaceTreatment: '',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '10',
    materialCode: '1302002369',
    materialName: '风扇门',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '11',
    materialCode: '1302002368',
    materialName: '门',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '12',
    materialCode: '1402000818',
    materialName: '下门2',
    specification: '',
    brand: '',
    material: '冷板QT235',
    surfaceTreatment: '',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '13',
    materialCode: '1302002367',
    materialName: '侧门',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '14',
    materialCode: '1302002366',
    materialName: '开关保护罩',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
  {
    id: '15',
    materialCode: '1302002365',
    materialName: '断路开关支架',
    specification: '',
    brand: '',
    material: '冷板',
    surfaceTreatment: '烤漆参考...',
    heatTreatment: '',
    oldMaterialCode: '',
  },
]

// 侧边栏菜单数据
export const menuItems: MenuItem[] = [
  { id: 'home', label: '首页', icon: 'home' },
  {
    id: 'material-basic',
    label: '物料基础管理',
    icon: 'settings',
    children: [
      { id: 'code-generator', label: '编码生成器', icon: 'hash' },
      { id: 'material-list', label: '物料列表', icon: 'list' },
      { id: 'substitute-material', label: '替代料管理', icon: 'arrow-left-right' },
      { id: 'prefer-restrict-mgmt', label: '优限选管理', icon: 'shield-check' },
    ],
  },
  {
    id: 'material-cert-flow',
    label: '物料认证管理',
    icon: 'file-check',
    children: [
      { id: 'cert-sample-import', label: '样品导入流程', icon: 'file-text' },
      { id: 'cert-small-batch', label: '小批导入流程', icon: 'file-text' },
      { id: 'cert-ppap', label: 'PPAP', icon: 'file-text' },
      { id: 'cert-special-approval', label: '特批流程', icon: 'file-text' },
    ],
  },
  {
    id: 'bom-management',
    label: '物料清单管理',
    icon: 'list-tree',
    children: [
      { id: 'pbom', label: 'PBOM管理', icon: 'file' },
      { id: 'ebom', label: 'EBOM管理', icon: 'file' },
      { id: 'super-bom', label: '超级BOM管理', icon: 'file-text' },
      { id: 'order-bom', label: '订单BOM管理', icon: 'file-check' },
      { id: 'long-lead-time', label: '长交期管理', icon: 'file-text' },
      { id: 'standard-metadata', label: '标准元数据', icon: 'database' },
    ],
  },
  {
    id: 'change-management',
    label: '工程变更管理',
    icon: 'git-branch',
    children: [
      { id: 'issue', label: '问题管理', icon: 'alert-triangle' },
      { id: 'ecr', label: 'ECR管理', icon: 'file-edit' },
      { id: 'ecn', label: 'ECN管理', icon: 'file-edit' },
      { id: 'eco', label: 'ECO管理', icon: 'file-check' },
      { id: 'dcn', label: 'DCN管理', icon: 'file-check' },
    ],
  },
  {
    id: 'drawing-management',
    label: '转图管理',
    icon: 'image',
    children: [],
  },
  {
    id: 'third-party',
    label: '第三方对接管理',
    icon: 'plug',
    children: [],
  },
  {
    id: 'standard-hours',
    label: '标准工时管理',
    icon: 'cog',
    children: [],
  },
  {
    id: 'attribute-management',
    label: '基础属性管理',
    icon: 'grid',
    children: [],
  },
  {
    id: 'online-form',
    label: '在线表单',
    icon: 'file-text',
    children: [],
  },
  {
    id: 'system-management',
    label: '系统管理',
    icon: 'cog',
    children: [
      { id: 'bom-permission', label: 'BOM权限管理', icon: 'shield' },
    ],
  },
  {
    id: 'workflow',
    label: '流程任务管理',
    icon: 'workflow',
    children: [],
  },
  {
    id: 'monitoring',
    label: '系统监控',
    icon: 'monitor',
    children: [],
  },
]

// 默认标签页
export const defaultTabs: Tab[] = [
  { id: 'material-list', label: '物料列表', icon: 'list', closable: false },
  { id: 'attribute-view', label: '属性视图映射配置', icon: 'star', closable: true },
  { id: 'attribute-table', label: '属性表映射配置', icon: 'star', closable: true },
  { id: 'user-online', label: '用户在线详情', icon: 'settings', closable: true },
]
