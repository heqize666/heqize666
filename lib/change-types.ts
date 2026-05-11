// 变更请求类型
export type ChangeType = 'ECN' | 'ECO' | 'ECR' | 'DCN'
export type ChangeStatus = 'draft' | 'pending' | 'reviewing' | 'approved' | 'rejected' | 'implemented' | 'closed'
export type ChangePriority = 'low' | 'medium' | 'high' | 'urgent'
export type ChangeCategory = 'design' | 'process' | 'material' | 'quality' | 'cost' | 'other'

// 变更单数据类型
export interface ChangeRequest {
  id: string
  changeNo: string
  changeType: ChangeType
  title: string
  description: string
  category: ChangeCategory
  priority: ChangePriority
  status: ChangeStatus
  requestor: string
  department: string
  createDate: string
  dueDate: string
  affectedParts: string[]
  reviewer: string
  approver: string
  implementor: string
  currentStep: string
  progress: number
  
  // ECR特有字段
  employeeId?: string           // 申请人工号
  position?: string             // 申请人岗位
  company?: string              // 所属公司
  businessOrg?: string          // 业务所属组织
  ecrType?: string              // 变更需求(ECR)类型
  issueNature?: string          // 问题性质
  affectedMaterialsList?: {     // 影响物料列表
    id: string
    materialCode: string
    materialName: string
    specModel: string
    category: string
    version: string
  }[]
  reasonLevel1?: string         // 变更需求的原因-一级分类
  reasonLevel2?: string         // 变更需求的原因-二级分类
  reasonDescription?: string    // 变更需求的原因-原因简述
  reasonSupplementary?: string  // 变更需求的原因补充说明
  affectedEquipment?: string    // 变更影响设备类别
  projectManager?: string       // 变更所负责的项目经理
  productLine?: string          // 变更所涉及的产品线（预估）
  changeLocation?: string       // 变更发生地
  attachments?: { name: string; url: string }[]  // 流程支持文件
  
  // 附表数据（分组1）
  detailTable?: {
    projectNo: string           // 项目号
    baseName: string            // 基地名称
    machineNo?: string          // 机台编号
    machineType: string         // 机型
    machineCount: number        // 机台数量
    position: string            // 部位
    module: string              // 模块
    materialCode: string        // 涉及到的物料编码
    changeType: string          // 变更类型
  }[]

  // 影响分析机台信息（不显示在附表）
  impactMachineRows?: {
    projectNo: string
    baseName: string
    machineNo: string
    machineType: string
    machineCount: number
    position: string
    module: string
    materialCode: string
    materialName: string
    changeType: string
  }[]
  
  // 分组信息
  executeChange?: boolean       // 是否执行变更
  productLineInvolved?: string  // 变更需求所涉及的产品线
  meetingMinutes?: string       // 评审会议纪要
  
  // 流转记录
  flowRecords?: {
    id: string
    timestamp: string           // 时间戳
    operator: string            // 处理人
    stepName: string            // 环节名称
    startTime: string           // 开始时间
    endTime?: string            // 结束时间
    duration?: string           // 任务历时
  }[]
  
  // ECN关联字段
  linkedECR?: string            // 关联的ECR单号
  bomMaterialCode?: string      // BOM物料编码
  bomMaterialName?: string      // BOM物料名称

  // ECN专有字段（对应image1-4四张截图的列）
  flowStatus?: string           // 流程状态（未发起/进行中/已结束）
  flowCode?: string             // 流程编号
  currentNodeName?: string      // 当前节点名称
  finalNodeInfo?: string        // 终审节点信息
  currentNodeHandler?: string   // 当前节点处理人
  changeSchemeEngineer?: string // 变更方案_研发工程师
  projectManagerOwner?: string  // 归属项目经理
  archiveDate?: string          // 归档日期
  applicantPosition?: string    // 申请人岗位名称
  applicantDept?: string        // 申请人部门名称
  linkedECRNo?: string          // 对应工程变更ECR编号
  plmCode?: string              // PLM编码
  ecrChangeType?: string        // 变更类型(ecr类型)
  changeDegree?: string         // 程度（常规/紧急/特急）
  changeImpact?: string         // 影响（I级一般影响/II级较小影响/III级重大影响）
  groupRdSample?: string        // 集团研发样机
  ecnProductLine?: string       // ECN评估预分配产品线
  changeMethod?: string         // 变更方式（立即变更/用完旧料后变更）
  demandType?: string           // 需求类型（研发/采购等）
  impactCategory?: string       // 影响分类（机械变更/自身变更等）
  affectsDebugProgress?: string // 受影响模块是否影响调试进度
  debugProgressNote?: string    // 调试进度影响说明
  needsAfterSalesRework?: string // 受影响模块是否需售后返工
  materialReturnNote?: string   // 领退料说明
  processCoastImpact?: string   // 制造工艺成本影响
  processCoastNote?: string     // 工艺成本说明
  executabilityNote?: string    // 可执行性说明
  standardWorkHours?: string    // 单台标准工时
  changeExecuteLocation?: string // 变更执行地点
  executeLocationNote?: string  // 执行地点补充说明
  reduceMaterialDisposal?: string // 减少物料处置方式
  reduceMaterialPoNo?: string   // 减少物料采购需求单号
  addMaterialDisposal?: string  // 新增物料处置方式
  addMaterialDisposalNote?: string // 新增物料处置_补充说明
  reformDisposal?: string       // 改制处置方式
  reformDisposalNote?: string   // 改制处置方式_补充说明
  flowSupportFiles?: { name: string; url: string }[] // 流程支持文件
  
  // 变更明细（来自EBOM提交的差异项）
  diffItems?: import('./workflow-store').BOMDiffItem[]
  
  // 影响机台信息
  affectedMachines?: {
    projectId: string
    productName: string
    machines: { id: string; machineNo: string; machineName: string; location: string; status: string }[]
  }[]
}

// 变更影响项
export interface AffectedItem {
  id: string
  partNo: string
  partName: string
  revision: string
  changeContent: string
  beforeValue: string
  afterValue: string
}

// 审批记录
export interface ApprovalRecord {
  id: string
  step: string
  approver: string
  action: 'approve' | 'reject' | 'return'
  comment: string
  date: string
}

// 状态映射
export const statusMap: Record<ChangeStatus, { label: string; color: string; bgColor: string }> = {
  draft: { label: '草稿', color: '#666', bgColor: '#f0f0f0' },
  pending: { label: '待提交', color: '#fa8c16', bgColor: '#fff7e6' },
  reviewing: { label: '审核中', color: '#1890ff', bgColor: '#e6f7ff' },
  approved: { label: '已批准', color: '#52c41a', bgColor: '#f6ffed' },
  rejected: { label: '已驳回', color: '#f5222d', bgColor: '#fff1f0' },
  implemented: { label: '已实施', color: '#13c2c2', bgColor: '#e6fffb' },
  closed: { label: '已关闭', color: '#8c8c8c', bgColor: '#fafafa' },
}

export const priorityMap: Record<ChangePriority, { label: string; color: string; bgColor: string }> = {
  low: { label: '低', color: '#8c8c8c', bgColor: '#fafafa' },
  medium: { label: '中', color: '#1890ff', bgColor: '#e6f7ff' },
  high: { label: '高', color: '#fa8c16', bgColor: '#fff7e6' },
  urgent: { label: '紧急', color: '#f5222d', bgColor: '#fff1f0' },
}

export const typeMap: Record<ChangeType, { label: string; fullName: string; color: string }> = {
  ECN: { label: 'ECN', fullName: '工程变更通知', color: '#1890ff' },
  ECO: { label: 'ECO', fullName: '工程变更单', color: '#52c41a' },
  ECR: { label: 'ECR', fullName: '工程变更请求', color: '#fa8c16' },
  DCN: { label: 'DCN', fullName: '设计变更通知', color: '#722ed1' },
}

export const categoryMap: Record<ChangeCategory, string> = {
  design: '设计变更',
  process: '工艺变更',
  material: '材料变更',
  quality: '质量改进',
  cost: '成本优化',
  other: '其他',
}

// 模拟变更单数据
export const mockChangeRequests: ChangeRequest[] = [
  {
    id: '1',
    changeNo: 'ECN-2024-0001',
    changeType: 'ECN',
    title: '工程变更ECO评审单-李明-2026-04-20',
    description: '将汇流板材料从AL 6061变更为AL 7075以提高强度',
    category: 'material',
    priority: 'high',
    status: 'reviewing',
    requestor: '李明',
    department: '集团数智化/运维部',
    createDate: '2026-04-20',
    dueDate: '2026-05-15',
    affectedParts: ['BDR-0043701'],
    reviewer: '李明',
    approver: '王总监',
    implementor: '赵工',
    currentStep: '项目经理审核',
    progress: 45,
    // ECN专有字段
    flowStatus: '未发起',
    flowCode: '',
    currentNodeName: '',
    finalNodeInfo: '',
    currentNodeHandler: '',
    changeSchemeEngineer: '李明',
    projectManagerOwner: '',
    employeeId: 'XA0123',
    archiveDate: '',
    applicantPosition: '',
    company: 'F_拉普拉斯(西安)科技有限公司',
    applicantDept: '集团数智化/运维部',
    linkedECRNo: '',
    plmCode: 'BDR-0043701',
    ecrChangeType: '设计环节：技术革新、设...',
    changeDegree: '常规',
    changeImpact: 'III级 一般影响',
    groupRdSample: '订单机',
    ecnProductLine: '4',
    changeMethod: '立即变更',
    demandType: '研发',
    impactCategory: '机械变更',
    affectsDebugProgress: '',
    debugProgressNote: '',
    needsAfterSalesRework: '',
    materialReturnNote: '',
    processCoastImpact: '',
    processCoastNote: '',
    executabilityNote: '',
    standardWorkHours: '',
    changeExecuteLocation: '',
    executeLocationNote: '',
    reduceMaterialDisposal: '',
    reduceMaterialPoNo: '',
    addMaterialDisposal: '',
    addMaterialDisposalNote: '',
    reformDisposal: '',
    reformDisposalNote: '',
    flowSupportFiles: [{ name: 'ECN变更单模板-兰永源.xlsx', url: '#' }],
  },
  {
    id: '1b',
    changeNo: 'ECN-2026-0002',
    changeType: 'ECN',
    title: '工程变更ECO评审单-郭双发-2026-04-20',
    description: '采购降本替换方案',
    category: 'material',
    priority: 'medium',
    status: 'pending',
    requestor: '郭双发',
    department: '产品应用六部三组',
    createDate: '2026-04-20',
    dueDate: '2026-05-20',
    affectedParts: ['BDR-0043741'],
    reviewer: '郭双发',
    approver: '',
    implementor: '',
    currentStep: '',
    progress: 0,
    flowStatus: '未发起',
    flowCode: '',
    currentNodeName: '',
    finalNodeInfo: '',
    currentNodeHandler: '',
    changeSchemeEngineer: '郭双发',
    projectManagerOwner: '',
    employeeId: 'SZ3197',
    archiveDate: '',
    applicantPosition: '',
    company: '',
    applicantDept: '',
    linkedECRNo: '',
    plmCode: 'BDR-0043741',
    ecrChangeType: '',
    changeDegree: '',
    changeImpact: '',
    groupRdSample: '',
    ecnProductLine: '',
    changeMethod: '',
    demandType: '',
    impactCategory: '',
    flowSupportFiles: [],
  },
  {
    id: '1c',
    changeNo: 'ECN2026042001615',
    changeType: 'ECN',
    title: '工程变更ECO评审单-朱朝鹏-2026-04-20',
    description: '交付环节安装调试异常',
    category: 'process',
    priority: 'urgent',
    status: 'reviewing',
    requestor: '朱朝鹏',
    department: '机械组',
    createDate: '2026-04-20',
    dueDate: '2026-05-20',
    affectedParts: ['BDR-0043737'],
    reviewer: '陈术锐',
    approver: '',
    implementor: '',
    currentStep: '项目经理审核',
    progress: 30,
    flowStatus: '进行中',
    flowCode: 'ECO2026042001615',
    currentNodeName: '项目经理审核',
    finalNodeInfo: '',
    currentNodeHandler: '陈术锐',
    changeSchemeEngineer: '朱朝鹏',
    projectManagerOwner: '陈术锐',
    employeeId: 'XA0166',
    archiveDate: '',
    applicantPosition: '机械工程师',
    company: 'F_拉普拉斯(西安)科技有限公司',
    applicantDept: '机械组',
    linkedECRNo: '',
    plmCode: 'BDR-0043737',
    ecrChangeType: '交付环节：安装调试异常...',
    changeDegree: '紧急',
    changeImpact: 'III级 一般影响',
    groupRdSample: '订单机',
    ecnProductLine: '',
    changeMethod: '立即变更',
    demandType: '研发',
    impactCategory: '机械变更',
    flowSupportFiles: [
      { name: 'IOA变更单20260420.xlsx', url: '#' },
      { name: '机械手夹爪跨距大加垫片技术要求.doc', url: '#' },
    ],
  },
  {
    id: '1d',
    changeNo: 'ECN2026042001614',
    changeType: 'ECN',
    title: '工程变更ECO评审单-龙潭-2026-04-20',
    description: '设计环节：技术革新',
    category: 'design',
    priority: 'medium',
    status: 'reviewing',
    requestor: '龙潭',
    department: '项目六群项目三部',
    createDate: '2026-04-20',
    dueDate: '2026-05-20',
    affectedParts: ['BDR-0043747'],
    reviewer: '邱志',
    approver: '',
    implementor: '',
    currentStep: '项目经理审核',
    progress: 30,
    flowStatus: '进行中',
    flowCode: 'ECO2026042001614',
    currentNodeName: '项目经理审核',
    finalNodeInfo: '',
    currentNodeHandler: '邱志',
    changeSchemeEngineer: '龙潭',
    projectManagerOwner: '邱志',
    employeeId: 'SZ1603',
    archiveDate: '',
    applicantPosition: '',
    company: 'S_拉普拉斯新能源科技股份有限公司',
    applicantDept: '项目六群项目三部',
    linkedECRNo: '',
    plmCode: 'BDR-0043747',
    ecrChangeType: '设计环节：技术革新、设...',
    changeDegree: '常规',
    changeImpact: 'III级 一般影响',
    groupRdSample: '订单机',
    ecnProductLine: '9',
    changeMethod: '立即变更',
    demandType: '研发',
    impactCategory: '机械变更',
    flowSupportFiles: [],
  },
  {
    id: '1e',
    changeNo: 'ECN2026042001613',
    changeType: 'ECN',
    title: '工程变更ECO评审单-兰永朋-2026-04-20',
    description: '设计环节：技术革新',
    category: 'design',
    priority: 'medium',
    status: 'closed',
    requestor: '兰永朋',
    department: '道场标准化组',
    createDate: '2026-04-20',
    dueDate: '2026-04-30',
    affectedParts: ['BDR-0043736'],
    reviewer: '肖阳',
    approver: '肖阳',
    implementor: '',
    currentStep: '归档',
    progress: 100,
    flowStatus: '已结束',
    flowCode: 'ECO2026042001613',
    currentNodeName: '归档',
    finalNodeInfo: '{"Code":"0","Message":"单...',
    currentNodeHandler: '',
    changeSchemeEngineer: '兰永朋',
    projectManagerOwner: '肖阳',
    employeeId: 'XA0216',
    archiveDate: '2026-04-20',
    applicantPosition: '',
    company: 'S_拉普拉斯新能源科技股份有限公司',
    applicantDept: '道场标准化组',
    linkedECRNo: '',
    plmCode: 'BDR-0043736',
    ecrChangeType: '设计环节：技术革新、设...',
    changeDegree: '特急',
    changeImpact: '吸 重大影响',
    groupRdSample: '订单机',
    ecnProductLine: '用完旧料后变更',
    changeMethod: '立即变更',
    demandType: '研发',
    impactCategory: '机械变更',
    flowSupportFiles: [
      { name: '新增盒模及架阀盖堵.xlsx', url: '#' },
    ],
  },
  {
    id: '2',
    changeNo: 'ECO-2024-0002',
    changeType: 'ECO',
    title: '配电板结构优化',
    description: '优化配电板散热孔布局，提升散热效率',
    category: 'design',
    priority: 'medium',
    status: 'approved',
    requestor: '李工',
    department: '结构部',
    createDate: '2024-01-10',
    dueDate: '2024-02-01',
    affectedParts: ['1302002374'],
    reviewer: '张经理',
    approver: '王总监',
    implementor: '钱工',
    currentStep: '实施中',
    progress: 80,
  },
  {
    id: '3',
    changeNo: 'ECR-2024-0003',
    changeType: 'ECR',
    title: '工程变更ECR申请单-王工-20240118',
    description: '当前现场泵连接管进出端都是φ20的，实际在使用过程中，使用周期月20天左右，会出现泵连接酸排管接头部位堵塞，出现泵缺项异常。频率2次/月。',
    category: 'process',
    priority: 'medium',
    status: 'pending',
    requestor: '王工',
    department: '产品应用六部三组',
    createDate: '2024-01-18',
    dueDate: '2024-02-28',
    affectedParts: ['1302002373', '1302002369'],
    reviewer: '刘经理',
    approver: '陈总监',
    implementor: '',
    currentStep: '待提交',
    progress: 10,
    // ECR特有字段
    employeeId: 'SZ1118',
    position: '售后工程师',
    company: 'S_拉普拉斯新能源科技股份有限公司',
    businessOrg: 'S_拉普拉斯新能源科技股份有限公司',
    ecrType: '售后环节：客户需求变更、客户投诉集中、法规政策变化等。',
    reasonLevel1: '设计失误导致的性能问题',
    reasonLevel2: '尺寸错误',
    reasonDescription: '当前现场泵连接管进出端都是φ20的，实际在使用过程中，使用周期月20天左右，会出现泵连接酸排管接头部位堵塞，出现泵缺项异常。频率2次/月。\n现场验证φ30的连接管，现在RB9号机验证30天，安装运行均无异常，现场实际在运行30天后，与客户设备拆开接头部位，观察积粉情况，粉尘量很少，无堵塞风险。且连续验证30天，整台机无泵缺项异常。基于实际现场验证结果，客户要求RP剩余机台（9台机）平铺改善。',
    reasonSupplementary: '',
    affectedEquipment: '',
    projectManager: '陈斌鹏',
    productLine: '',
    changeLocation: '场外',
    attachments: [
      { name: '烟囱加粗泵管截图.png', url: '/attachments/pump-pipe.png' }
    ],
    // 附表数据
    detailTable: [
      {
        projectNo: 'RB9',
        baseName: '深圳基地',
        machineType: 'RP-200',
        machineCount: 9,
        position: '泵连接管',
        module: '气路模块',
        materialCode: '1302002373',
        changeType: '尺寸变更',
      }
    ],
    // 分组信息
    executeChange: false,
    productLineInvolved: '',
    meetingMinutes: '',
    // 流转记录
    flowRecords: [
      {
        id: 'f1',
        timestamp: '2024-01-18 17:38:40',
        operator: '王工',
        stepName: '开始',
        startTime: '2024-01-18 17:38:40',
        endTime: '2024-01-18 17:38:40',
      },
      {
        id: 'f2',
        timestamp: '2024-01-18 17:38:40',
        operator: '王工',
        stepName: '发起人',
        startTime: '2024-01-18 17:38:40',
        endTime: '2024-01-18 17:38:40',
      },
      {
        id: 'f3',
        timestamp: '2024-01-18 17:53:48',
        operator: '刘经理',
        stepName: '申请人直属领导审批',
        startTime: '2024-01-18 17:38:40',
        endTime: '2024-01-18 17:53:48',
        duration: '0小时15分7秒',
      },
      {
        id: 'f4',
        timestamp: '2024-01-18 17:53:48',
        operator: '陈斌鹏',
        stepName: '项目经理审批',
        startTime: '2024-01-18 17:53:48',
      },
    ],
  },
  {
    id: '4',
    changeNo: 'ECN-2024-0004',
    changeType: 'ECN',
    title: '支撑钣金尺寸调整',
    description: '根据客户反馈调整支撑钣金的安装孔位尺寸',
    category: 'design',
    priority: 'urgent',
    status: 'reviewing',
    requestor: '赵工',
    department: '研发部',
    createDate: '2024-01-20',
    dueDate: '2024-01-25',
    affectedParts: ['1302002371'],
    reviewer: '李经理',
    approver: '王总监',
    implementor: '孙工',
    currentStep: '部门审核',
    progress: 30,
  },
  {
    id: '5',
    changeNo: 'DCN-2024-0005',
    changeType: 'DCN',
    title: '侧门把手设计更新',
    description: '更新侧门把手造型以符合新的产品外观标准',
    category: 'design',
    priority: 'low',
    status: 'draft',
    requestor: '周工',
    department: '设计部',
    createDate: '2024-01-22',
    dueDate: '2024-03-15',
    affectedParts: ['1302002367'],
    reviewer: '',
    approver: '',
    implementor: '',
    currentStep: '草稿',
    progress: 5,
  },
  {
    id: '6',
    changeNo: 'ECO-2024-0006',
    changeType: 'ECO',
    title: '开关保护罩加强',
    description: '增加开关保护罩厚度以提高耐冲击性',
    category: 'design',
    priority: 'high',
    status: 'implemented',
    requestor: '��工',
    department: '研发部',
    createDate: '2024-01-05',
    dueDate: '2024-01-20',
    affectedParts: ['1302002366'],
    reviewer: '张经理',
    approver: '王总监',
    implementor: '郑工',
    currentStep: '已完成',
    progress: 100,
  },
  {
    id: '7',
    changeNo: 'ECN-2024-0007',
    changeType: 'ECN',
    title: '断路开关支架材料升级',
    description: '将支架材料升级为不锈钢以提高耐���蚀性',
    category: 'material',
    priority: 'medium',
    status: 'rejected',
    requestor: '陈工',
    department: '研发部',
    createDate: '2024-01-08',
    dueDate: '2024-02-10',
    affectedParts: ['1302002365'],
    reviewer: '李经理',
    approver: '王总监',
    implementor: '',
    currentStep: '已驳回',
    progress: 0,
  },
  {
    id: '8',
    changeNo: 'ECR-2024-0008',
    changeType: 'ECR',
    title: '气源模组接口优化',
    description: '优化SMC气源模组的快插接口布局',
    category: 'design',
    priority: 'medium',
    status: 'reviewing',
    requestor: '林工',
    department: '研发部',
    createDate: '2024-01-16',
    dueDate: '2024-02-20',
    affectedParts: ['1402000821'],
    reviewer: '张经理',
    approver: '陈总监',
    implementor: '',
    currentStep: '成本评估',
    progress: 55,
  },
  {
    id: '9',
    changeNo: 'ECO-2024-0009',
    changeType: 'ECO',
    title: '下门表面处理工艺变更',
    description: '将烤漆工艺变更为喷塑以提高耐久性',
    category: 'process',
    priority: 'low',
    status: 'approved',
    requestor: '黄工',
    department: '工艺部',
    createDate: '2024-01-12',
    dueDate: '2024-03-01',
    affectedParts: ['1402000819', '1402000818'],
    reviewer: '刘经理',
    approver: '王总监',
    implementor: '马工',
    currentStep: '待实施',
    progress: 70,
  },
  {
    id: '10',
    changeNo: 'DCN-2024-0010',
    changeType: 'DCN',
    title: '分气模块减重设计',
    description: '通过结构优化减轻分气模块重量15%',
    category: 'design',
    priority: 'high',
    status: 'closed',
    requestor: '杨工',
    department: '研发部',
    createDate: '2023-12-20',
    dueDate: '2024-01-15',
    affectedParts: ['1402000820'],
    reviewer: '李经理',
    approver: '王总监',
    implementor: '罗工',
    currentStep: '已关闭',
    progress: 100,
  },
]

// 变更影响项模拟数据
export const mockAffectedItems: AffectedItem[] = [
  {
    id: '1',
    partNo: '1302002375',
    partName: '汇流板',
    revision: 'A',
    changeContent: '材料变更',
    beforeValue: 'AL 6061',
    afterValue: 'AL 7075',
  },
  {
    id: '2',
    partNo: '1302002376',
    partName: '汇流板支架',
    revision: 'B',
    changeContent: '配合尺寸调整',
    beforeValue: '孔径Φ6',
    afterValue: '孔径Φ8',
  },
]

// 变更流程转换关系
export const changeFlowMap = {
  ECR: {
    next: ['ECN', 'ECO'] as const,
    canConvertTo: ['ECN', 'ECO'] as const,
    description: '工程变更请求可转换为ECN或ECO',
  },
  ECN: {
    next: ['ECO'] as const,
    canConvertTo: ['ECO'] as const,
    description: '工程变更通知可转换为ECO执行',
  },
  ECO: {
    next: [] as const,
    canConvertTo: [] as const,
    description: '工程变更单为最终执行单据',
  },
  DCN: {
    next: ['ECN'] as const,
    canConvertTo: ['ECN'] as const,
    description: '设计变更通知可转换为ECN',
  },
}

// 变更关联关系
export interface ChangeRelation {
  id: string
  sourceNo: string
  sourceType: ChangeType
  targetNo: string
  targetType: ChangeType
  relationType: 'converted_from' | 'converted_to' | 'related'
  createDate: string
}

// 模拟变更关联数据
export const mockChangeRelations: ChangeRelation[] = [
  {
    id: '1',
    sourceNo: 'ECR-2024-0003',
    sourceType: 'ECR',
    targetNo: 'ECN-2024-0001',
    targetType: 'ECN',
    relationType: 'converted_to',
    createDate: '2024-01-15',
  },
  {
    id: '2',
    sourceNo: 'ECN-2024-0001',
    sourceType: 'ECN',
    targetNo: 'ECO-2024-0002',
    targetType: 'ECO',
    relationType: 'converted_to',
    createDate: '2024-01-16',
  },
]

// 不同变更类型的流程步骤
export const workflowStepsByType: Record<ChangeType, { name: string; key: string }[]> = {
  ECR: [
    { name: '发起请求', key: 'initiate' },
    { name: '初步评估', key: 'initial_review' },
    { name: '可行���分析', key: 'feasibility' },
    { name: '转换审批', key: 'convert_approval' },
  ],
  ECN: [
    { name: '发起通知', key: 'initiate' },
    { name: '部门审核', key: 'dept_review' },
    { name: '技术评审', key: 'tech_review' },
    { name: '成本评估', key: 'cost_review' },
    { name: '领导审批', key: 'leader_approval' },
    { name: '发布通知', key: 'publish' },
  ],
  ECO: [
    { name: '发起变更', key: 'initiate' },
    { name: '技术确认', key: 'tech_confirm' },
    { name: '资源分配', key: 'resource_alloc' },
    { name: '实施执行', key: 'implement' },
    { name: '效果验证', key: 'verify' },
    { name: '关闭确认', key: 'close' },
  ],
  DCN: [
    { name: '设计提案', key: 'propose' },
    { name: '设计评审', key: 'design_review' },
    { name: '标准化审核', key: 'standard_review' },
    { name: '批准发布', key: 'approve' },
  ],
}

// 审批记录模拟数据
export const mockApprovalRecords: ApprovalRecord[] = [
  {
    id: '1',
    step: '发起申请',
    approver: '张工',
    action: 'approve',
    comment: '提交变更申请',
    date: '2024-01-15 09:30',
  },
  {
    id: '2',
    step: '部门审核',
    approver: '李经理',
    action: 'approve',
    comment: '同意变更，技术可行',
    date: '2024-01-16 14:20',
  },
  {
    id: '3',
    step: '技术评审',
    approver: '评审组',
    action: 'approve',
    comment: '已完成技术评审，建议实施',
    date: '2024-01-18 16:45',
  },
]
