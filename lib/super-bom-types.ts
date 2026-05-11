// 超级BOM数据类型定义

// 状态体系对齐规格书：创建中 → 已发布 → 已禁用（废弃只针对有订单BOM的模板）
export type SuperBOMStatus = "创建中" | "已发布" | "已禁用" | "已废弃"
export type MaterialAttrType = "配置类" | "特征类" | "外购" | "自制" | "虚项" | "选配料件"
export type ConfigAttrType = "可选择" | "可修改" | "可替换" | "固定"
// 约束类型对齐规格书：互斥/依赖/必选，以及与(AND)/或(OR)复合条件
export type ConstraintType = "互斥" | "依赖" | "必选" | "与条件" | "或条件"
export type VersionStatus = "生效" | "归档" | "作废"

// 物料属性（键值对，挂在 BOMChildItem 的选配子项上）
export interface MaterialAttribute {
  key: string    // 属性名，如 "功率"、"电压"、"规格等级"
  value: string  // 属性值，如 "380W"、"48V"、"H410"
}

// 属性约束规则：基于属性值之间的逻辑关系驱动选配过滤
// 语义：当多个条件（AND/OR 组合）同时/任一成立时
//       则目标特征类（支持多个）只允许/禁止选择匹配的物料
export type AttrConstraintEffect = "仅允许" | "禁止"
export type ConditionLogic = "AND" | "OR"  // 多条件之间的逻辑关系

// 单个触发条件
export interface ConstraintCondition {
  id: string
  featureId: string      // 条件特征类 id
  featureCode: string    // 条件特征类物料编码
  attrKey: string        // 属性名（如 "容量"）
  attrValue: string      // 属性值（如 "8G"）
}

// 单个约束目标
export interface ConstraintTarget {
  id: string
  featureId: string      // 目标特征类 id
  featureCode: string    // 目标特征类物料编码
  attrKey: string        // 目标属性名
  attrValue: string      // 目标属性值
}

export interface AttributeConstraint {
  id: string
  name: string               // 规则名称，便于识别
  isActive: boolean

  // 多条件触发（新格式，优先使用）
  conditions: ConstraintCondition[]
  conditionLogic: ConditionLogic  // AND：所有条件成立；OR：任一条件成立

  // 约束效果
  effect: AttrConstraintEffect   // 仅允许 | 禁止

  // 多目标（新格式，优先使用）
  targets: ConstraintTarget[]

  description: string

  // 旧格式兼容字段（单条件/单目标，向后兼容）
  condFeatureId?: string
  condFeatureCode?: string
  condAttrKey?: string
  condAttrValue?: string
  tgtFeatureId?: string
  tgtFeatureCode?: string
  tgtAttrKey?: string
  tgtAttrValue?: string
}

// 产品分类节点（左侧分类树）
export interface ProductCategory {
  id: string
  code: string
  name: string
  children?: ProductCategory[]
}

export interface SuperBOMApprover {
  id: string
  name: string
  role: string
  status: "待审批" | "已通过" | "已驳回"
  comment?: string
  approvedAt?: string
}

export interface SuperBOMApprovalRecord {
  version: string
  submittedAt: string
  submittedBy: string
  approvers: SuperBOMApprover[]
  result?: "已通过" | "已驳回"
  completedAt?: string
}

export interface BOMChildItem {
  id: string
  materialCode: string
  materialName: string
  materialAttr: MaterialAttrType
  specification: string
  unit: string
  quantity: number
  ratio?: number          // 材料比例(%)
  configAttr: ConfigAttrType
  remark: string
  attributes?: MaterialAttribute[]  // 物料属性（仅选配子项使用）
  subItems?: BOMChildItem[] // 支持嵌套(特征BOM)
}

// 基础约束条件/目标的匹配模式：按具体物料 or 按物料属性（类别属性）
export type ConstraintMatchMode = "material" | "attribute"

// 多属性条件中单条属性
export interface AttrConditionItem {
  id: string
  key: string               // 属性名，如 "材质"
  value: string             // 属性值，如 "S304"
  /** 与上一条的逻辑关系（第一条忽略） */
  logic: "AND" | "OR"
}

export interface ConfigConstraint {
  id: string
  type: ConstraintType
  featureItemId: string   // 所属特征类物料编码（规则作用的维度）
  featureItemName: string

  // ── 来源（条件方）──
  sourceMatchMode: ConstraintMatchMode  // "material"=指定物料，"attribute"=按属性匹配
  sourceItemId: string        // 具体物料 id（material 模式）
  sourceItemName: string
  /** 多属性条件列表（attribute 模式） */
  sourceAttrConditions: AttrConditionItem[]
  // 兼容旧字段（迁移期保留，新逻辑使用 sourceAttrConditions）
  sourceAttrKey?: string
  sourceAttrValue?: string

  // ── 目标（结论方）──
  targetFeatureItemId: string    // 目标特征类 id（可与源特征类不同）
  targetFeatureItemName: string
  targetMatchMode: ConstraintMatchMode
  targetItemId: string        // 具体物料 id（material 模式）
  targetItemName: string
  /** 多属性条件列表（attribute 模式） */
  targetAttrConditions: AttrConditionItem[]
  targetAttrKey?: string
  targetAttrValue?: string

  description: string
  isActive: boolean
  priority: number
}

export interface SuperBOMVersion {
  version: string         // V1.0, V1.1, ...
  status: VersionStatus
  createdAt: string
  createdBy: string
  changeLog: string
  bomItems: BOMChildItem[]
  constraints: ConfigConstraint[]
  attributeConstraints?: AttributeConstraint[]
}

export interface SuperBOMRecord {
  id: string
  bomCode: string         // BOM编码: PZ-DN-V1.0
  productName: string     // 产品名称（超级BOM模板名称）
  parentMaterialCode: string  // 顶级节点物料编码（配置类父项）
  parentMaterialName: string
  parentMaterialAttr: MaterialAttrType
  codeLevel1?: string     // 一级分类 code
  codeLevel2?: string     // 二级分类 code
  codeLevel3?: string     // 三级分类 code
  specModel?: string      // 规格型号
  brand?: string          // 品牌
  material?: string       // 材质
  categoryId: string      // 关联产品分类 id（必填）
  categoryName: string    // 产品分类名称
  department: string
  responsible: string     // 负责人
  currentVersion: string  // 当前版本号
  status: SuperBOMStatus
  hasOrderBOM: boolean    // 是否已生成订单BOM（影响禁用/废弃逻辑）
  bomItems: BOMChildItem[]
  constraints: ConfigConstraint[]
  attributeConstraints: AttributeConstraint[]  // 基于属性的约束规则
  versions: SuperBOMVersion[]
  approvalRecords: SuperBOMApprovalRecord[]
  createdAt: string
  createdBy: string
  updatedAt: string
  updatedBy: string
  remark: string
  syncStatus?: "已同步" | "同步失败" | "同步中" | "未同步"
  syncTime?: string
}

// 变更记录
export interface SuperBOMChangeRecord {
  id: string
  bomId: string
  changeNo: string        // 变更单号
  changeType: "物料替换" | "特征项变更" | "配置规则调整" | "用量调整" | "版本回滚" | "其他"
  reason: string
  affectedRange: string
  status: "草稿" | "评审中" | "执行中" | "已归档" | "已驳回"
  applicant: string
  applyDate: string
  reviewers: string[]
  reviewResult?: "通过" | "驳回"
  reviewComment?: string
  executedAt?: string
  archivedAt?: string
  fromVersion: string
  toVersion?: string
}

// 查询过滤条件
export interface SuperBOMFilter {
  keyword: string
  parentMaterialCode: string
  status: SuperBOMStatus | "all"
  version: string
  responsible: string
  department: string
  categoryId: string   // 按产品分类过滤
  dateFrom: string
  dateTo: string
}
