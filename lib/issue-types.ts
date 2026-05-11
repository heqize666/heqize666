// 问题管理类型定义

// 问题状态（按图片规范）
export type IssueStatus =
  | 'no_ecr'          // 未创建ECR
  | 'ecr_creating'    // ECR创建中
  | 'ecr_reviewing'   // ECR审核中
  | 'ecn_processing'  // ECN处理中
  | 'ecr_closed'      // ECR已关闭
  | 'completed'       // 问题已完成
  | 'cancelled'       // 问题已取消

// 问题来源（OA→PDCA枚举）
export type IssueSource =
  | 'after_sales'     // 售后整机
  | 'production'      // 生产现场
  | 'quality'         // 质量检测
  | 'customer'        // 客户反馈
  | 'supplier'        // 供应商反馈
  | 'internal'        // 内部发现
  | 'field'           // 售后现场
  | 'audit'           // 审核发现
  | 'other'           // 其他

// 问题大类（OA→PDCA枚举）
export type IssueMajorCategory =
  | 'material_short'      // 料少发
  | 'material_wrong'      // 料错发来料不良
  | 'transport_damage'    // 运输损坏
  | 'factory_install'     // 厂内安装
  | 'runtime_abnormal'    // 运行中异常
  | 'software_issue'      // 软件问题
  | 'design_issue'        // 设计问题

// 问题小类（OA→PDCA枚举，部分与大类联动）
export type IssueMinorCategory =
  | 'no_checklist_no_material'  // 无清单无物料
  | 'checklist_missing'         // 有清单缺料
  | 'checklist_inconsistent'    // 清单与物料不一致
  | 'assembly_error'            // 装配错误
  | 'electrical_material'       // 电气物料
  | 'sheet_metal'               // 钣金物料
  | 'quartz'                    // 石英件
  | 'shenzhen_delivery'         // 深圳发货
  | 'supplier_delivery'         // 供应商发货
  | 'base_transfer'             // 基地间调拨
  | 'not_installed'             // 未装
  | 'wrong_installed'           // 错装
  | 'assembly_nonstandard'      // 装配不规范
  | 'electrical_material2'      // 电气物料（小类）
  | 'sheet_metal2'              // 钣金
  | 'quartz2'                   // 石英件（小类）
  | 'upper_machine'             // 上位机
  | 'lower_machine'             // 下位机
  | 'structure_issue'           // 结构问题
  | 'control_issue'             // 控制问题
  | 'process_missing'           // 有流程未发
  | 'transformation_material'   // 改造铺料
  | 'equipment_optimization'    // 设备优化
  | 'customer_requirement'      // 客户需求
  | 'install_error'             // 安装失误
  | 'operation_error'           // 操作失误
  | 'material_lost'             // 物料丢失
  | 'pipe_damage'               // 炸管损坏（大批量损坏）
  | 'other_requirement'         // 其他需求
  | 'silicon_carbide'           // 碳化硅

// 问题性质
export type IssueNature =
  | 'functional'
  | 'performance'
  | 'reliability'
  | 'safety'
  | 'process'
  | 'cost'
  | 'quality'
  | 'environmental'
  | 'other'

// 严重程度
export type IssueSeverity =
  | 'critical'
  | 'major'
  | 'minor'
  | 'suggestion'

// 问题单数据类型（完整字段，按图片规范编号对齐）
export interface Issue {
  id: string
  issueNo: string                  // 整改单号（PDCA自动生成）
  ecrNo?: string                   // ECR单号（自动填写，字段38）
  ecrResponsible?: string          // ECR当前负责人（自动填写，字段37）
  status: IssueStatus              // 问题状态（字段36）

  sourceOrderNo?: string           // 来源单号（字段3，可为空）
  source: IssueSource              // 问题来源（字段2）
  initiator?: string               // 发起人（字段5，系统自动/OA发起人）
  projectBase?: string             // 项目基地（字段8，对接ERP→OA→PDCA）
  projectNo?: string               // 项目号（字段7）
  machineCode?: string             // 机台编码（字段6）
  machineCount?: number            // 机台数量（字段15）

  majorCategory?: IssueMajorCategory  // 问题大类（字段13）
  minorCategory?: IssueMinorCategory  // 问题小类（字段14）

  // 以下为原有字段保持兼容
  title: string
  description: string
  nature?: IssueNature
  severity: IssueSeverity

  customerName?: string
  customerBase?: string
  machineType?: string
  equipmentCode?: string
  equipmentType?: string
  equipmentGeneration?: string
  equipmentCategory?: string
  issueCategory?: string
  location?: string
  affectedProducts: string[]
  affectedParts: string[]
  linkedECRId?: string
  linkedECRNo?: string

  reporter: string
  reporterDept: string
  assignee: string
  assigneeDept: string

  reportDate: string
  dueDate: string
  resolveDate?: string
  closeDate?: string

  // ── 详情页新增字段（按图片规范）──
  occurrenceDate?: string          // 发生日期
  defectLevel?: string             // 缺陷等级
  verificationCycle?: string       // 验证周期
  correctivePlanDate?: string      // 整改计划回复时间
  correctionDate?: string          // 整改时间
  abnormalFrequency?: string       // 异常频次
  fieldProcess?: string            // 现场处理过程
  fieldTempMeasure?: string        // 现场临时措施
  initialRootCause?: string        // 初步原因分析
  issueNatureField?: string        // 问题性质
  anomalyImages?: string[]         // 异常图片
  defectDescription?: string       // 不良描述

  rootCause?: string               // 原因分析
  impactAnalysis?: string
  temporarySolution?: string       // 临时改善措施
  tempDueDate?: string             // 临时完成时间
  tempResponsible?: string         // 临时责任人
  tempDept?: string                // 临时整改部门

  longTermMeasure?: string         // 长期改善措施
  longTermDueDate?: string         // 长期完成时间
  longTermResponsible?: string     // 长期责任人
  longTermDept?: string            // 长期整改部门

  report8D?: string                // 8D改善报告
  solutionImplemented?: string     // 方案实施（是/否）
  implementRemark?: string         // 实施备注

  permanentSolution?: string
  improvementPlan?: string
  progress?: string
  progressResult?: string
  problemLevel?: string

  attachments: IssueAttachment[]
  logs: IssueLog[]
}

export interface IssueAttachment {
  id: string
  fileName: string
  fileType: string
  fileSize: number
  uploadDate: string
  uploader: string
}

export interface IssueLog {
  id: string
  action: string
  operator: string
  date: string
  comment: string
  fromStatus?: IssueStatus
  toStatus?: IssueStatus
}

// ── 状态映射 ──────────────────────────────────────────────────
export const issueStatusMap: Record<IssueStatus, { label: string; color: string; bgColor: string }> = {
  no_ecr:        { label: '未创建ECR',  color: '#8c8c8c', bgColor: '#fafafa' },
  ecr_creating:  { label: 'ECR创建中',  color: '#fa8c16', bgColor: '#fff7e6' },
  ecr_reviewing: { label: 'ECR审核中',  color: '#1890ff', bgColor: '#e6f7ff' },
  ecn_processing:{ label: 'ECN处理中',  color: '#722ed1', bgColor: '#f9f0ff' },
  ecr_closed:    { label: 'ECR已关闭',  color: '#595959', bgColor: '#f5f5f5' },
  completed:     { label: '问题已完成',  color: '#52c41a', bgColor: '#f6ffed' },
  cancelled:     { label: '问题已取消',  color: '#f5222d', bgColor: '#fff1f0' },
}

// ── 来源映射 ──────────────────────────────────────────────────
export const issueSourceMap: Record<IssueSource, { label: string; color: string }> = {
  after_sales: { label: '售后整机',   color: '#fa8c16' },
  production:  { label: '生产现场',   color: '#1890ff' },
  quality:     { label: '质量检测',   color: '#52c41a' },
  customer:    { label: '客户反馈',   color: '#fa8c16' },
  supplier:    { label: '供应商反馈', color: '#722ed1' },
  internal:    { label: '内部发现',   color: '#13c2c2' },
  field:       { label: '售后现场',   color: '#eb2f96' },
  audit:       { label: '审核发现',   color: '#faad14' },
  other:       { label: '其他',       color: '#8c8c8c' },
}

// ── 大类映射 ──────────────────────────────────────────────────
export const issueMajorCategoryMap: Record<IssueMajorCategory, string> = {
  material_short:     '料少发',
  material_wrong:     '料错发来料不良',
  transport_damage:   '运输损坏',
  factory_install:    '厂内安装',
  runtime_abnormal:   '运行中异常',
  software_issue:     '软件问题',
  design_issue:       '设计问题',
}

// ── 小类映射 ──────────────────────────────────────────────────
export const issueMinorCategoryMap: Record<IssueMinorCategory, string> = {
  no_checklist_no_material:  '无清单无物料',
  checklist_missing:         '有清单缺料',
  checklist_inconsistent:    '清单与物料不一致',
  assembly_error:            '装配错误',
  electrical_material:       '电气物料',
  sheet_metal:               '钣金物料',
  quartz:                    '石英件',
  shenzhen_delivery:         '深圳发货',
  supplier_delivery:         '供应商发货',
  base_transfer:             '基地间调拨',
  not_installed:             '未装',
  wrong_installed:           '错装',
  assembly_nonstandard:      '装配不规范',
  electrical_material2:      '电气物料',
  sheet_metal2:              '钣金',
  quartz2:                   '石英件',
  upper_machine:             '上位机',
  lower_machine:             '下位机',
  structure_issue:           '结构问题',
  control_issue:             '控制问题',
  process_missing:           '有流程未发',
  transformation_material:   '改造铺料',
  equipment_optimization:    '设备优化',
  customer_requirement:      '客户需求',
  install_error:             '安装失误',
  operation_error:           '操作失误',
  material_lost:             '物料丢失',
  pipe_damage:               '炸管损坏（大批量损坏）',
  other_requirement:         '其他需求',
  silicon_carbide:           '碳化硅',
}

// ── 性质映射 ──────────────────────────────────────────────────
export const issueNatureMap: Record<IssueNature, { label: string; color: string; bgColor: string }> = {
  functional:    { label: '功能缺陷',   color: '#f5222d', bgColor: '#fff1f0' },
  performance:   { label: '性能问题',   color: '#fa8c16', bgColor: '#fff7e6' },
  reliability:   { label: '可靠性问题', color: '#722ed1', bgColor: '#f9f0ff' },
  safety:        { label: '安全隐患',   color: '#eb2f96', bgColor: '#fff0f6' },
  process:       { label: '工艺问题',   color: '#1890ff', bgColor: '#e6f7ff' },
  cost:          { label: '成本优化',   color: '#52c41a', bgColor: '#f6ffed' },
  quality:       { label: '质量改进',   color: '#13c2c2', bgColor: '#e6fffb' },
  environmental: { label: '环保要求',   color: '#389e0d', bgColor: '#f6ffed' },
  other:         { label: '其他',       color: '#8c8c8c', bgColor: '#fafafa' },
}

// ── 严重程度映射 ──────────────────────────────────────────────
export const issueSeverityMap: Record<IssueSeverity, { label: string; color: string; bgColor: string }> = {
  critical:   { label: '致命', color: '#f5222d', bgColor: '#fff1f0' },
  major:      { label: '严重', color: '#fa8c16', bgColor: '#fff7e6' },
  minor:      { label: '一般', color: '#1890ff', bgColor: '#e6f7ff' },
  suggestion: { label: '建议', color: '#52c41a', bgColor: '#f6ffed' },
}

// ── 旧的 issueTypeMap 保留兼容 ────────────────────────────────
export type IssueType =
  | 'quality' | 'design' | 'process' | 'material'
  | 'assembly' | 'performance' | 'safety' | 'other'

export const issueTypeMap: Record<IssueType, { label: string; color: string }> = {
  quality:     { label: '质量问题', color: '#f5222d' },
  design:      { label: '设计缺陷', color: '#fa8c16' },
  process:     { label: '工艺问题', color: '#1890ff' },
  material:    { label: '材料问题', color: '#722ed1' },
  assembly:    { label: '装配问题', color: '#13c2c2' },
  performance: { label: '性能问题', color: '#52c41a' },
  safety:      { label: '安全问题', color: '#eb2f96' },
  other:       { label: '其他',     color: '#8c8c8c' },
}

// ── 模拟数据 ─────────────────────────────────────────────────
export const mockIssues: Issue[] = [
  {
    id: 'issue-1',
    issueNo: 'SSH202506290008',
    ecrNo: 'ECR-2024-0003',
    ecrResponsible: '李强',
    status: 'ecr_creating',
    sourceOrderNo: 'SHWTTB-20250624-1528',
    source: 'after_sales',
    initiator: '王明',
    projectBase: '晶科表花一期',
    projectNo: 'OX012-00201G',
    machineCode: 'OX012(005L1)',
    machineCount: 26,
    majorCategory: 'design_issue',
    minorCategory: 'structure_issue',
    title: '电池组不能充电',
    description: '客户反馈电池组在某些情况下无法充电，导致设备无法正常使用',
    nature: 'reliability',
    severity: 'critical',
    customerBase: '杭州基地',
    machineType: 'BMS-3000',
    location: '充电控制板',
    affectedProducts: ['电池管理系统 V3.0'],
    affectedParts: ['充电控制器', 'BMS主板'],
    linkedECRId: 'ecr-1',
    linkedECRNo: 'ECR-2024-0003',
    reporter: '王明',
    reporterDept: '售后服务部',
    assignee: '李强',
    assigneeDept: '研发部',
    reportDate: '2024-03-15',
    dueDate: '2024-04-15',
    rootCause: '充电控制器固件存在缺陷，导致在特定条件下无法识别充电信号',
    improvementPlan: '更新固件版本至V3.1，修复充电识别逻辑',
    progress: '已完成测��，待发布',
    attachments: [],
    logs: [],
  },
  {
    id: 'issue-2',
    issueNo: 'SSH202504180021',
    status: 'ecr_reviewing',
    source: 'after_sales',
    initiator: '客服小王',
    projectBase: '上海基地',
    projectNo: 'SH-009',
    machineCode: 'INV-2000-001',
    machineCount: 5,
    majorCategory: 'runtime_abnormal',
    minorCategory: 'structure_issue',
    title: '配电板散热不良导致过热',
    description: '客户反馈设备运行2小时后配电板温度异常升高，影响设备稳定性',
    nature: 'performance',
    severity: 'major',
    customerBase: '上海基地',
    machineType: 'Inverter-2000',
    location: '配电板',
    affectedProducts: ['控制柜A型'],
    affectedParts: ['1302002374'],
    reporter: '客服小王',
    reporterDept: '客服部',
    assignee: '赵工程师',
    assigneeDept: '研发部',
    reportDate: '2024-01-15',
    dueDate: '2024-01-30',
    rootCause: '散热片设计不合理，散热面积不足',
    improvementPlan: '增加散热片，优化气流方向',
    progress: '已列入优化计划',
    attachments: [],
    logs: [],
  },
  {
    id: 'issue-3',
    issueNo: 'SSH202503270015',
    status: 'no_ecr',
    source: 'production',
    initiator: '质检员小李',
    projectBase: '深圳基地',
    projectNo: 'SZ-007',
    machineCode: 'PRS-5000-002',
    machineCount: 3,
    majorCategory: 'factory_install',
    minorCategory: 'assembly_nonstandard',
    title: '风扇门冲压变形超差',
    description: '质检发现风扇门冲压后平面度超差0.5mm',
    nature: 'process',
    severity: 'minor',
    location: '冲压模具',
    affectedProducts: ['通风组件'],
    affectedParts: ['1302002373', '1302002369'],
    reporter: '质检员小李',
    reporterDept: '质量部',
    assignee: '钱工艺师',
    assigneeDept: '工艺部',
    reportDate: '2024-01-18',
    dueDate: '2024-02-05',
    rootCause: '冲压模具磨损导致成型精度下降',
    improvementPlan: '更新模具，增加校形工序',
    progress: '待ECR转换',
    attachments: [],
    logs: [],
  },
  {
    id: 'issue-4',
    issueNo: 'SSH202502120009',
    status: 'ecn_processing',
    source: 'field',
    initiator: '售后工程师',
    projectBase: '成都基地',
    projectNo: 'CD-003',
    machineCode: 'CAB-1000-003',
    machineCount: 12,
    majorCategory: 'material_wrong',
    minorCategory: 'sheet_metal',
    title: '支撑钣金表面处理脱落',
    description: '售后反馈现场设备支撑钣金烤漆脱落，影响外观',
    nature: 'quality',
    severity: 'minor',
    customerBase: '成都基地',
    machineType: 'Cabinet-1000',
    location: '支撑板',
    affectedProducts: ['机柜底座'],
    affectedParts: ['1302002371'],
    reporter: '售后工程师',
    reporterDept: '售后部',
    assignee: '工艺组',
    assigneeDept: '工艺部',
    reportDate: '2024-01-20',
    dueDate: '2024-02-10',
    rootCause: '喷漆工艺参数不达标',
    improvementPlan: '改进喷漆工艺和质检标准',
    progress: '待分配处理',
    attachments: [],
    logs: [],
  },
  {
    id: 'issue-5',
    issueNo: 'SSH202501080003',
    status: 'completed',
    source: 'internal',
    initiator: '测试工程师',
    projectBase: '北京基地',
    projectNo: 'BJ-005',
    machineCode: 'AIR-300-005',
    machineCount: 8,
    majorCategory: 'factory_install',
    minorCategory: 'assembly_error',
    title: '气源模组接口松动',
    description: '内部测试发现气源模组快插接口在振动测试后松动',
    nature: 'reliability',
    severity: 'major',
    customerBase: '北京基地',
    machineType: 'AirSource-300',
    location: '接口卡扣',
    affectedProducts: ['气源模组-300系列'],
    affectedParts: ['1402000821'],
    reporter: '测试工程师',
    reporterDept: '测试部',
    assignee: '孙工程师',
    assigneeDept: '研发部',
    reportDate: '2024-01-08',
    dueDate: '2024-01-18',
    resolveDate: '2024-01-16',
    rootCause: '接口卡扣设计强度不足',
    improvementPlan: '更换加强型卡扣，增加振动测试标准',
    progress: '已解决',
    attachments: [],
    logs: [],
  },
]
